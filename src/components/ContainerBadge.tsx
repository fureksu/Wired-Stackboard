import { useEffect, useState } from 'react'
import { BriefcaseBusiness, CircleDollarSign, CircleUserRound, Fingerprint, Gift, ShoppingCart, Shield, Star, TreePine, VenetianMask, Wrench } from 'lucide-react'
import { listContainers, PRIVATE_WINDOW, type Container } from '../lib/containers'

const icons: Record<string, typeof Fingerprint> = {
  private: VenetianMask,
  fingerprint: Fingerprint,
  briefcase: BriefcaseBusiness,
  cart: ShoppingCart,
  fence: Shield,
  dollar: CircleDollarSign,
  gift: Gift,
  circle: CircleUserRound,
  vacation: TreePine,
  food: ShoppingCart,
  fruit: ShoppingCart,
  pet: Star,
  tree: TreePine,
  chill: Star,
  trophy: Star,
  fence2: Shield,
  wrench: Wrench,
}
const colors: Record<string, string> = {
  blue: '#0a84ff', turquoise: '#00c79a', green: '#30b44b', yellow: '#d49500',
  orange: '#f07500', red: '#e94242', pink: '#e540a1', purple: '#a35de5',
  toolbar: '#808080', gray: '#808080',
}

export function useContainer(containerId?: string) {
  const [container, setContainer] = useState<Container | null>(null)
  useEffect(() => {
    let live = true
    setContainer(null)
    if (!containerId) return
    if (containerId === PRIVATE_WINDOW) { setContainer({ id: PRIVATE_WINDOW, name: 'Private window', color: 'purple', icon: 'private' }); return }
    void listContainers().then((all) => {
      if (live) setContainer(all.find((item) => item.id === containerId) ?? null)
    }).catch(() => {})
    return () => { live = false }
  }, [containerId])
  return container
}

export function containerColor(container: Container | null): string | undefined {
  return container ? colors[container.color] ?? '#808080' : undefined
}

export function ContainerBadge({ container }: { container: Container | null }) {
  if (!container) return null
  const Icon = icons[container.icon ?? ''] ?? CircleUserRound
  return <Icon aria-label={container.id === PRIVATE_WINDOW ? container.name : `${container.name} container`} role="img" className="mr-1 h-3.5 w-3.5 shrink-0 self-center" style={{ color: containerColor(container) }} />
}
