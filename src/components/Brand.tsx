import { asset, BRAND } from '../site'

/** The Flare app icon. Small sizes use the 64px file; larger ones the 180px file. */
export function FlareMark({ size = 28 }: { size?: number }) {
  return (
    <img
      className="flare-mark"
      src={asset(size <= 32 ? 'brand/flare-icon-64.png' : 'brand/flare-icon-180.png')}
      width={size}
      height={size}
      alt=""
    />
  )
}

export function Brand() {
  return (
    <span className="brand-lockup">
      <FlareMark />
      <span className="brand-name">{BRAND}</span>
    </span>
  )
}
