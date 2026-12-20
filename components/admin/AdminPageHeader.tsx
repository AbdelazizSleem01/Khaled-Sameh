'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { FaArrowLeft, FaPlus } from 'react-icons/fa'

interface AdminPageHeaderProps {
  title: string
  subtitle?: string
  icon?: React.ReactNode
  count?: number
  countLabel?: string
  addLabel?: string
  onAdd?: () => void
  backHref?: string
  extraActions?: React.ReactNode
}

export default function AdminPageHeader({
  title,
  subtitle,
  icon,
  count,
  countLabel,
  addLabel,
  onAdd,
  backHref = '/admin/dashboard',
  extraActions,
}: AdminPageHeaderProps) {
  const router = useRouter()

  return (
    <header className="flex items-center justify-between gap-3 mb-5 sm:mb-7">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
        {icon && (
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-coffee-brown text-white flex items-center justify-center shrink-0 shadow-sm">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-coffee-dark truncate">
              {title}
            </h1>
            {typeof count === 'number' && (
              <span className="badge badge-sm sm:badge-md bg-coffee-brown border-none text-white tabular-nums shrink-0">
                {count}
                {countLabel ? ` ${countLabel}` : ''}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs sm:text-sm text-coffee-medium truncate mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {extraActions}

        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            title={addLabel || 'Add New'}
            aria-label={addLabel || 'Add New'}
            className="btn btn-sm btn-square sm:w-auto sm:px-4 bg-coffee-brown hover:bg-coffee-dark text-white border-none gap-2 shadow-sm"
          >
            <FaPlus className="text-xs sm:text-sm shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">
              {addLabel || 'Add New'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => router.push(backHref)}
          title="Back to Dashboard"
          aria-label="Back to Dashboard"
          className="btn btn-sm btn-square sm:w-auto sm:px-4 btn-outline border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white hover:border-coffee-brown gap-2"
        >
          <FaArrowLeft className="text-xs sm:text-sm shrink-0" />
          <span className="hidden sm:inline whitespace-nowrap">Dashboard</span>
        </button>
      </div>
    </header>
  )
}