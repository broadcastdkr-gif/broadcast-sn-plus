/**
 * TabletSplitView - Layout split 70/30 pour tablette
 * Vue quasi-régie pour supervision
 */

import React from 'react'
import { cn } from '../../lib/utils'

interface TabletSplitViewProps {
  main: React.ReactNode
  sidebar: React.ReactNode
  className?: string
}

const TabletSplitView: React.FC<TabletSplitViewProps> = ({
  main,
  sidebar,
  className,
}) => {
  return (
    <div className={cn('tablet-split-view', className)}>
      <div className="tablet-split-main">
        {main}
      </div>
      <div className="tablet-split-sidebar">
        {sidebar}
      </div>
    </div>
  )
}

export default TabletSplitView

