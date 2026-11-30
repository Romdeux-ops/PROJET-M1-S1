import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from 'lucide-react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'

import { useTheme } from '@/lib/theme'

const Toaster = ({ ...props }: ToasterProps) => {
  const theme = useTheme((s) => s.theme)

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
          // richColors : les couleurs par defaut de sonner sont un peu sous 4,5:1 ; on reprend celles du theme.
          '--success-bg': 'color-mix(in oklab, var(--success) 12%, var(--popover))',
          '--success-text': 'var(--success)',
          '--success-border': 'color-mix(in oklab, var(--success) 30%, var(--popover))',
          '--error-bg': 'color-mix(in oklab, var(--destructive) 10%, var(--popover))',
          '--error-text': 'var(--destructive)',
          '--error-border': 'color-mix(in oklab, var(--destructive) 30%, var(--popover))',
          '--warning-bg': 'color-mix(in oklab, var(--warning) 22%, var(--popover))',
          '--warning-text': 'var(--warning-text)',
          '--warning-border': 'color-mix(in oklab, var(--warning) 45%, var(--popover))',
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
