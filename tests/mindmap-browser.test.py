#!/usr/bin/env python3
"""
《大学模拟器 · 华清四年》v27.1 思维导图自动化交互测试（真实无头 Chromium，桌面端 + 移动端 + 离线阻断校验）
运行方式：python3 tests/mindmap-browser.test.py
"""
import os
import re
import sys
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
HTML_PATH = ROOT / "docs" / "huaqing_story_mindmap.html"
FILE_URL = f"file://{HTML_PATH}"


def main():
    assert HTML_PATH.exists(), f"Missing mindmap file: {HTML_PATH}"
    html_text = HTML_PATH.read_text(encoding="utf-8")
    assert "EXIT_ACQUIRED" not in html_text, "Mindmap must NOT contain EXIT_ACQUIRED"
    assert "国奖" not in html_text, "Mindmap must NOT contain retired term 国奖"
    assert "DOWNSIZED_STUDIO" in html_text, "Mindmap must include DOWNSIZED_STUDIO"
    assert "L2_OUTSOURCE_MATCH" in html_text, "Mindmap must include L2_OUTSOURCE_MATCH"
    assert "华清四年_全故事线思维导图_v27.1.png" in html_text, "Mindmap must use v27.1 export filename"
    assert "华清四年_全故事线思维导图_v25.png" not in html_text, "Old v25 filename must be removed"
    found_urls = set(re.findall(r'https?://[^\s"\'<>]+', html_text))
    external_urls = {u for u in found_urls if u != "http://www.w3.org/2000/svg"}
    assert not external_urls and "tailwindcss.min.js" not in html_text, f"Mindmap must be 100% offline self-contained, found external URLs: {external_urls}"

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            # =================================================================
            # 1. 桌面端（1280x800）+ 严格离线路由拦截测试
            # =================================================================
            context = browser.new_context(viewport={"width": 1280, "height": 800}, accept_downloads=True)
            page = context.new_page()
            console_errors = []
            page_errors = []
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: page_errors.append(str(err)))

            # 拦截全部外网请求模拟断网双击打开
            page.route("http://**/*", lambda route: route.abort())
            page.route("https://**/*", lambda route: route.abort())

            page.goto(FILE_URL, wait_until="load")
            meta = page.evaluate("() => window.__MINDMAP_META__")
            assert meta["version"] == "v27.1", f"Expected v27.1, got {meta}"
            assert meta["endingLeafCount"] == 28, f"Expected 28 ending leaf nodes, got {meta['endingLeafCount']}"
            assert meta["totalNodes"] >= 100, f"Expected rich node tree, got {meta['totalNodes']}"

            # 验证 hearing (--chart-3) 与 evidence (--chart-7) 颜色严格区分
            colors = page.evaluate("""() => {
                const s = getComputedStyle(document.documentElement);
                return { c3: s.getPropertyValue('--chart-3').trim(), c7: s.getPropertyValue('--chart-7').trim() };
            }""")
            assert colors["c3"] and colors["c7"] and colors["c3"] != colors["c7"], f"Color collision: {colors}"

            # 验证 离线样式布局完整（top-header 高度正常、mapContainer 有真实宽高）
            layout = page.evaluate("""() => {
                const h = document.querySelector('.top-header').getBoundingClientRect();
                const m = document.getElementById('mapContainer').getBoundingClientRect();
                return { hh: h.height, mw: m.width, mh: m.height };
            }""")
            assert layout["hh"] > 60 and layout["mw"] > 900 and layout["mh"] > 450, f"Offline layout broken: {layout}"

            # 验证 Bug 6：点击 branchTabs 切换筛选时，右侧详情面板同步刷新到对应分支
            page.locator('[data-branch-tab="evidence"]').click()
            assert not page.locator("#detailPanel").evaluate("el => el.classList.contains('hidden')")
            assert "暗线" in page.locator("#detailTitle").inner_text()

            page.locator('[data-branch-tab="endings"]').click()
            assert "28" in page.locator("#detailTitle").inner_text()

            # 验证 Bug 5：分支内优先搜索，不强行重置 activeFilter，且自动打开右侧详情抽屉
            page.locator("#btnCloseDetail").click()
            assert page.locator("#detailPanel").evaluate("el => el.classList.contains('hidden')")
            page.locator("#searchInput").fill("NO.00")
            assert page.evaluate("() => window.__MINDMAP_STATE__.activeFilter") == "endings", "Search must stay in active branch"
            assert not page.locator("#detailPanel").evaluate("el => el.classList.contains('hidden')"), "Search match must open detail drawer"
            assert "NO.00" in page.locator("#detailTitle").inner_text()

            # 当前分支（endings）无命中 → 展示跨全图按钮，点击后切全图命中 48h 调度节点（G3_RELAY）
            page.locator("#searchInput").fill("G3_RELAY")
            assert page.evaluate("() => window.__MINDMAP_STATE__.activeFilter") == "endings"
            assert not page.locator("#btnCrossSearch").evaluate("el => el.classList.contains('hidden')")
            page.locator("#btnCrossSearch").click()
            assert page.evaluate("() => window.__MINDMAP_STATE__.activeFilter") == "all"
            assert "G3" in page.locator("#detailTitle").inner_text() or "48" in page.locator("#detailTitle").inner_text()

            # 清空搜索，测试详情内下级分支跳转（[data-jump]）
            page.locator("#btnClearSearch").click()
            page.locator('[data-branch-tab="heroines"]').click()
            page.locator('[data-jump="char_zhou"]').click()
            assert "周子昂" in page.locator("#detailTitle").inner_text(), "Jump to independent Zhou Zi'ang node failed"

            # 验证 Bug 7：全展开 28 结局 + 全部分支后 fitToScreen 不裁切
            page.locator('[data-branch-tab="all"]').click()
            page.locator("#btnCloseDetail").click()
            page.locator("#btnExpandAll").click()
            fit_check = page.evaluate("""() => {
                const st = window.__MINDMAP_STATE__;
                const rect = document.getElementById('mapContainer').getBoundingClientRect();
                const left = st.bounds.minX * st.scale + st.tx;
                const right = st.bounds.maxX * st.scale + st.tx;
                const top = st.bounds.minY * st.scale + st.ty;
                const bottom = st.bounds.maxY * st.scale + st.ty;
                return { scale: st.scale, left, right, top, bottom, cw: rect.width, ch: rect.height };
            }""")
            assert fit_check["scale"] >= 0.08, f"Scale below min: {fit_check}"
            assert fit_check["left"] >= -5 and fit_check["top"] >= -5, f"Top/left clipped: {fit_check}"
            assert fit_check["right"] <= fit_check["cw"] + 5 and fit_check["bottom"] <= fit_check["ch"] + 5, f"Bottom/right clipped: {fit_check}"

            # 验证 Bug 1, 2, 3：大纲模式下切换筛选与展开后导出 PNG（非空 + 正确版本文件名 + SVG 刷新为最新分支）
            page.locator("#btnViewOutline").click()
            page.locator('[data-branch-tab="endings"]').click()
            page.locator("#btnExpandAll").click()
            with tempfile.TemporaryDirectory() as tmpdir:
                with page.expect_download(timeout=15000) as dl_info:
                    page.locator("#btnExportPng").click()
                dl = dl_info.value
                assert dl.suggested_filename == "华清四年_全故事线思维导图_v27.1.png", f"Wrong filename: {dl.suggested_filename}"
                out_png = Path(tmpdir) / dl.suggested_filename
                dl.save_as(str(out_png))
                png_bytes = out_png.read_bytes()
                assert len(png_bytes) > 15000, f"Exported PNG too small: {len(png_bytes)} bytes"
                assert png_bytes[:8] == b"\x89PNG\r\n\x1a\n", "Invalid PNG signature"
                # 确认导图 bounds 已同步切换至 endings 分支（节点数应含 28 结局叶节点而非旧全图）
                exported_nodes = page.evaluate("() => window.__MINDMAP_STATE__.nodePositions.size")
                assert exported_nodes == 37, f"Outline export must re-render endings subtree (1 root + 1 branch + 7 groups + 28 leaves = 37), got {exported_nodes}"

            assert not console_errors, f"Desktop console errors: {console_errors}"
            assert not page_errors, f"Desktop page errors: {page_errors}"
            print(
                f"[DESKTOP PASS] 1280x800 离线校验通过 | 节点={meta['totalNodes']} 结局叶节点={meta['endingLeafCount']} "
                f"| 全展缩放={fit_check['scale']:.3f} 零裁切 | 大纲导出PNG={len(png_bytes)} bytes ({dl.suggested_filename})"
            )
            context.close()

            # =================================================================
            # 2. 移动端视口（390x844）交互与底部抽屉测试
            # =================================================================
            m_ctx = browser.new_context(viewport={"width": 390, "height": 844})
            m_page = m_ctx.new_page()
            m_console = []
            m_errors = []
            m_page.on("console", lambda msg: m_console.append(msg.text) if msg.type == "error" else None)
            m_page.on("pageerror", lambda err: m_errors.append(str(err)))
            m_page.route("http://**/*", lambda route: route.abort())
            m_page.route("https://**/*", lambda route: route.abort())

            m_page.goto(FILE_URL, wait_until="load")
            assert m_page.locator("#btnMobileTools").is_visible(), "Mobile filter toggle must be visible at 390px"
            m_page.locator("#btnMobileTools").click()
            assert m_page.locator("#branchTabs").is_visible(), "Toggling mobile tools must show branch tabs"
            m_page.locator('[data-branch-tab="evidence"]').click()
            drawer_rect = m_page.locator("#detailPanel").bounding_box()
            assert drawer_rect and drawer_rect["width"] >= 380 and drawer_rect["y"] > 150, f"Mobile bottom drawer invalid: {drawer_rect}"
            assert not m_console, f"Mobile console errors: {m_console}"
            assert not m_errors, f"Mobile page errors: {m_errors}"
            print(
                f"[MOBILE PASS]  390x844 离线校验通过 | 筛选栏可展开 | 底部抽屉宽度={drawer_rect['width']:.0f}px y={drawer_rect['y']:.0f}px | 0 报错"
            )
            m_ctx.close()
        finally:
            browser.close()

    print("ALL MINDMAP INTERACTIVE BROWSER TESTS PASSED (DESKTOP + MOBILE + OFFLINE + OUTLINE PNG EXPORT)!")


if __name__ == "__main__":
    main()
