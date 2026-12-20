import { Link } from 'react-router-dom'
import { Icon } from './Icon'

export function SubmissionReceipt({ id }: { id: string }) {
  return (
    <section role="status" className="rounded-xl bg-olive-tint border border-olive p-xl flex flex-col items-start gap-md">
      <div className="flex items-center gap-sm text-olive">
        <Icon name="check_circle" className="text-[24px]" />
        <h2 className="font-title text-title-lg">Başvurunuzu aldık</h2>
      </div>
      <p className="font-body text-body-md text-charcoal">Başvuru numaranız <strong>#{id}</strong></p>
      <Link to={'/basvuru-takip?id=' + encodeURIComponent(id)}
        className="inline-flex items-center gap-xs font-label text-label-lg text-olive hover:text-charcoal underline underline-offset-4">
        Başvurunuzu buradan takip edebilirsiniz
        <Icon name="arrow_forward" className="text-[18px]" />
      </Link>
    </section>
  )
}
