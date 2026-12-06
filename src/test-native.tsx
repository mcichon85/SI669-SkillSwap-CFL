import React from 'react'

type AnyProps = Record<string, any>
const normalizeStyle = (style: any): AnyProps => {
  if (typeof style === 'function') style = style({ pressed: false, hovered: false })
  if (Array.isArray(style)) return Object.assign({}, ...style.map(normalizeStyle))
  return style && typeof style === 'object' ? style : {}
}
const cleanProps = (props: AnyProps) => {
  const { accessibilityRole, accessibilityLabel, accessibilityState, accessibilityLiveRegion, pointerEvents, style, placeholderTextColor, showsHorizontalScrollIndicator, showsVerticalScrollIndicator, keyboardShouldPersistTaps, keyboardVerticalOffset, behavior, ...rest } = props
  return {
    ...rest,
    ...(style ? { style: { ...normalizeStyle(style), ...(pointerEvents === 'none' ? { pointerEvents: 'none' } : {}) } as React.CSSProperties } : {}),
    ...(accessibilityRole ? { role: accessibilityRole } : {}),
    ...(accessibilityLabel ? { 'aria-label': accessibilityLabel } : {}),
    ...(accessibilityState?.selected !== undefined ? { 'aria-selected': accessibilityState.selected } : {}),
    ...(accessibilityState?.expanded !== undefined ? { 'aria-expanded': accessibilityState.expanded } : {}),
    ...(accessibilityState?.disabled !== undefined ? { 'aria-disabled': accessibilityState.disabled } : {}),
    ...(accessibilityLiveRegion ? { 'aria-live': accessibilityLiveRegion } : {}),
  }
}

export const View = React.forwardRef<HTMLDivElement, AnyProps>(({ children, ...props }, ref) => <div ref={ref} {...cleanProps(props)}>{children}</div>)
export const Text = React.forwardRef<HTMLSpanElement, AnyProps>(({ children, ...props }, ref) => <span ref={ref} {...cleanProps(props)}>{children}</span>)
export const Pressable = React.forwardRef<HTMLDivElement, AnyProps>(({ children, onPress, ...props }, ref) => <div ref={ref} tabIndex={0} onClick={onPress} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') onPress?.(event) }} {...cleanProps(props)}>{children}</div>)
export const TextInput = React.forwardRef<HTMLInputElement | HTMLTextAreaElement, AnyProps>(({ multiline, onChangeText, ...props }, ref) => {
  const Component = multiline ? 'textarea' : 'input'
  return <Component ref={ref as never} onChange={(event) => onChangeText?.(event.currentTarget.value)} {...cleanProps(props)} />
})
export const ScrollView = React.forwardRef<any, AnyProps>(({ children, horizontal, contentContainerStyle, ...props }, ref) => {
  const node = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(ref, () => ({ scrollTo: () => node.current?.scrollTo?.(0, 0) }), [])
  return <div ref={node} {...cleanProps({ ...props, style: [props.style, contentContainerStyle, horizontal && { overflowX: 'auto' }] })}>{children}</div>
})
export const KeyboardAvoidingView = View
export const Modal = ({ visible, children }: AnyProps) => visible ? <>{children}</> : null
export const Platform = { OS: 'web', select: (values: AnyProps) => values.web ?? values.default }
const flatten = (style: any): AnyProps => Array.isArray(style) ? Object.assign({}, ...style.map(flatten)) : style && typeof style === 'object' ? style : {}
export const StyleSheet = { create: <T extends AnyProps>(styles: T) => styles, flatten, absoluteFillObject: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } }
export const BackHandler = { addEventListener: () => ({ remove: () => undefined }) }
export const useWindowDimensions = () => ({ width: 390, height: 844, scale: 1, fontScale: 1 })
