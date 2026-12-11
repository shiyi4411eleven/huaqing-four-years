import React, { useEffect, useRef } from 'react';

export interface ViewProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverClass?: string;
  hoverStopPropagation?: boolean;
  catchMove?: boolean;
}

export const View = React.forwardRef<HTMLDivElement, ViewProps>(
  ({ hoverClass: _hc, hoverStopPropagation: _hsp, catchMove: _cm, ...rest }, ref) => (
    <div ref={ref} {...rest} />
  ),
);
View.displayName = 'View';

export interface TextProps extends React.HTMLAttributes<HTMLSpanElement> {
  selectable?: boolean;
  userSelect?: boolean;
  numberOfLines?: number;
}

export const Text = React.forwardRef<HTMLSpanElement, TextProps>(
  ({ selectable: _s, userSelect: _us, numberOfLines: _nol, ...rest }, ref) => (
    <span ref={ref} {...rest} />
  ),
);
Text.displayName = 'Text';

export interface ImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'onLoad' | 'onError'> {
  mode?: 'aspectFill' | 'aspectFit' | 'widthFix' | 'heightFix' | 'scaleToFill' | string;
  lazyLoad?: boolean;
  fadeIn?: boolean;
  webp?: boolean;
  onLoad?: (e: React.SyntheticEvent<HTMLImageElement>) => void;
  onError?: (e: React.SyntheticEvent<HTMLImageElement>) => void;
}

export const Image = React.forwardRef<HTMLImageElement, ImageProps>(
  ({ mode = 'scaleToFill', lazyLoad, fadeIn: _fi, webp: _w, className = '', style, ...rest }, ref) => {
    const modeClass =
      mode === 'aspectFill'
        ? 'object-cover'
        : mode === 'aspectFit'
          ? 'object-contain'
          : mode === 'widthFix'
            ? 'h-auto object-contain'
            : 'object-fill';
    return (
      <img
        ref={ref}
        loading={lazyLoad ? 'lazy' : 'eager'}
        decoding="async"
        draggable={false}
        className={`${modeClass} ${className}`.trim()}
        style={style}
        {...rest}
      />
    );
  },
);
Image.displayName = 'Image';

export interface ScrollViewProps extends React.HTMLAttributes<HTMLDivElement> {
  scrollY?: boolean;
  scrollX?: boolean;
  scrollIntoView?: string;
  scrollWithAnimation?: boolean;
  enhanced?: boolean;
  showScrollbar?: boolean;
  enableFlex?: boolean;
}

export const ScrollView = React.forwardRef<HTMLDivElement, ScrollViewProps>(
  (
    {
      scrollY,
      scrollX,
      scrollIntoView,
      scrollWithAnimation,
      enhanced: _e,
      showScrollbar: _sb,
      enableFlex: _ef,
      className = '',
      style,
      ...rest
    },
    forwardedRef,
  ) => {
    const innerRef = useRef<HTMLDivElement | null>(null);
    const setRefs = (node: HTMLDivElement | null) => {
      innerRef.current = node;
      if (typeof forwardedRef === 'function') forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    };

    useEffect(() => {
      if (!scrollIntoView || !innerRef.current) return;
      const target = innerRef.current.querySelector(`#${CSS.escape(scrollIntoView)}`);
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({
          behavior: scrollWithAnimation ? 'smooth' : 'auto',
          block: 'nearest',
        });
      }
    }, [scrollIntoView, scrollWithAnimation]);

    const overflowStyle: React.CSSProperties = {
      overflowY: scrollY ? 'auto' : undefined,
      overflowX: scrollX ? 'auto' : undefined,
      WebkitOverflowScrolling: 'touch',
      ...style,
    };

    return (
      <div
        ref={setRefs}
        className={`hq-scrollview ${className}`.trim()}
        style={overflowStyle}
        {...rest}
      />
    );
  },
);
ScrollView.displayName = 'ScrollView';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  openType?: string;
  hoverClass?: string;
  onAgreePrivacyAuthorization?: () => void;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ openType: _ot, hoverClass: _hc, onAgreePrivacyAuthorization, onClick, type = 'button', className = '', ...rest }, ref) => (
    <button
      ref={ref}
      type={type}
      className={`cursor-pointer border-0 outline-none ${className}`.trim()}
      onClick={(e) => {
        onClick?.(e);
        onAgreePrivacyAuthorization?.();
      }}
      {...rest}
    />
  ),
);
Button.displayName = 'Button';

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onInput' | 'onChange'> {
  onInput?: (e: { detail: { value: string }; target: HTMLInputElement }) => void;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  placeholderClass?: string;
  placeholderStyle?: string;
  confirmType?: string;
  maxlength?: number;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      onInput,
      onChange,
      placeholderClass: _pc,
      placeholderStyle: _ps,
      confirmType: _ct,
      maxlength,
      maxLength,
      className = '',
      ...rest
    },
    ref,
  ) => (
    <input
      ref={ref}
      maxLength={maxLength ?? maxlength}
      className={`outline-none ${className}`.trim()}
      onChange={(e) => {
        onChange?.(e);
        onInput?.({ detail: { value: e.target.value }, target: e.target });
      }}
      {...rest}
    />
  ),
);
Input.displayName = 'Input';
