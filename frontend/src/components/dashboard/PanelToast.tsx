import { Icon } from '../common/Icon'

/** Short confirmation message at the bottom right of the panel */
export function PanelToast({ message }: { message: string | null }) {
  return (
    <div
      id="panel-toast"
      hidden={!message}
      role="status"
      aria-live="polite"
      className="fixed bottom-lg right-lg z-[60] inline-flex items-center gap-sm rounded-full bg-charcoal text-ivory px-lg py-sm font-label text-label-md shadow-lg"
    >
      <Icon name="check_circle" className="text-[18px]" />
      <span>{message}</span>
    </div>
  )
}
