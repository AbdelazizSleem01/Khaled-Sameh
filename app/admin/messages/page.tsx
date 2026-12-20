'use client'

import React, { useEffect, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
  FaEnvelope,
  FaEnvelopeOpen,
  FaCheckCircle,
  FaExclamationTriangle,
  FaSearch,
  FaTimes,
  FaUser,
  FaClock,
  FaTrash,
  FaReply,
  FaPaperPlane,
} from 'react-icons/fa'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import AdminModal from '@/components/admin/AdminModal'

interface Message {
  _id: string
  name: string
  email: string
  message: string
  status: 'new' | 'read' | 'replied'
  reply?: string
  repliedAt?: string
  createdAt: string
  updatedAt: string
}

export default function MessagesPage() {
  const { status } = useSession()
  const router = useRouter()
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null)
  const [replyText, setReplyText] = useState('')
  const [sendingReply, setSendingReply] = useState(false)
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [notification, setNotification] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 4000)
  }

  const fetchMessages = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/messages?limit=100')
      if (response.ok) {
        const data = await response.json()
        setMessages(data)
      }
    } catch (error) {
      console.error('Error fetching messages:', error)
      showNotification('error', 'Failed to fetch messages')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated') {
      fetchMessages()
    }
  }, [status, router, fetchMessages])

  const filteredMessages = messages.filter((msg) => {
    if (filterStatus !== 'all' && msg.status !== filterStatus) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      return (
        msg.name.toLowerCase().includes(q) ||
        msg.email.toLowerCase().includes(q) ||
        msg.message.toLowerCase().includes(q)
      )
    }
    return true
  })

  const handleMarkAsRead = async (messageId: string) => {
    try {
      const response = await fetch(`/api/messages/${messageId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'markAsRead' }),
      })
      if (response.ok) {
        await fetchMessages()
        if (selectedMessage?._id === messageId) {
          setSelectedMessage({ ...selectedMessage, status: 'read' })
        }
        showNotification('success', 'Message marked as read')
      }
    } catch {
      showNotification('error', 'Failed to mark as read')
    }
  }

  const handleSendReply = async () => {
    if (!selectedMessage || !replyText.trim()) return
    try {
      setSendingReply(true)
      const response = await fetch(`/api/messages/${selectedMessage._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reply', reply: replyText }),
      })
      if (response.ok) {
        await fetchMessages()
        setReplyText('')
        setSelectedMessage(null)
        showNotification('success', 'Reply sent successfully!')
      } else {
        showNotification('error', 'Failed to send reply')
      }
    } catch {
      showNotification('error', 'Failed to send reply')
    } finally {
      setSendingReply(false)
    }
  }

  const handleDeleteMessage = async (messageId: string) => {
    if (!confirm('Are you sure you want to delete this message?')) return
    try {
      const response = await fetch(`/api/messages/${messageId}`, { method: 'DELETE' })
      if (response.ok) {
        await fetchMessages()
        setSelectedMessage(null)
        showNotification('success', 'Message deleted successfully')
      }
    } catch {
      showNotification('error', 'Failed to delete message')
    }
  }

  const getStatusBadge = (msgStatus: string) => {
    const map = {
      new: { cls: 'bg-blue-100 text-blue-800 border-blue-200', icon: FaEnvelope, text: 'New' },
      read: { cls: 'bg-cyan-100 text-cyan-800 border-cyan-200', icon: FaEnvelopeOpen, text: 'Read' },
      replied: { cls: 'bg-green-100 text-green-800 border-green-200', icon: FaCheckCircle, text: 'Replied' },
    }
    const item = map[msgStatus as keyof typeof map] || map.new
    const Icon = item.icon
    return (
      <span className={`badge badge-sm border ${item.cls} gap-1 font-semibold`}>
        <Icon className="text-[10px]" />
        {item.text}
      </span>
    )
  }

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50 p-4">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4" />
          <p className="text-coffee-dark text-lg">Loading Messages...</p>
        </div>
      </div>
    )
  }

  const statCards = [
    {
      label: 'Total',
      value: messages.length,
      icon: FaEnvelope,
      iconBg: 'bg-coffee-brown',
      textCls: 'text-coffee-dark',
      borderCls: 'border-coffee-medium/40',
    },
    {
      label: 'New',
      value: messages.filter((m) => m.status === 'new').length,
      icon: FaEnvelope,
      iconBg: 'bg-blue-500',
      textCls: 'text-blue-700',
      borderCls: 'border-blue-200',
    },
    {
      label: 'Read',
      value: messages.filter((m) => m.status === 'read').length,
      icon: FaEnvelopeOpen,
      iconBg: 'bg-cyan-500',
      textCls: 'text-cyan-700',
      borderCls: 'border-cyan-200',
    },
    {
      label: 'Replied',
      value: messages.filter((m) => m.status === 'replied').length,
      icon: FaCheckCircle,
      iconBg: 'bg-green-500',
      textCls: 'text-green-700',
      borderCls: 'border-green-200',
    },
  ]

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light to-amber-50 p-3 sm:p-5 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <AdminPageHeader
          title="Messages"
          subtitle="Manage and respond to visitor messages"
          icon={<FaEnvelope className="text-base sm:text-lg" />}
        />

        {notification && (
          <div
            className={`alert border mb-4 rounded-xl text-sm ${
              notification.type === 'success'
                ? 'bg-green-50 border-green-300 text-green-800'
                : 'bg-red-50 border-red-300 text-red-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {notification.type === 'success' ? (
                <FaCheckCircle className="text-green-600 shrink-0" />
              ) : (
                <FaExclamationTriangle className="text-red-600 shrink-0" />
              )}
              <span className="font-medium">{notification.message}</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-4 gap-2 sm:gap-4 mb-5">
          {statCards.map((stat) => (
            <div
              key={stat.label}
              className={`h-full rounded-xl sm:rounded-2xl bg-white/90 border ${stat.borderCls} shadow-sm p-2 sm:p-4 flex flex-col items-center sm:items-stretch text-center sm:text-left justify-between gap-1.5 sm:gap-2`}
            >
              <div className="flex flex-col-reverse sm:flex-row items-center sm:justify-between gap-1 sm:gap-2 w-full">
                <span className="text-[11px] sm:text-sm font-semibold text-coffee-medium leading-tight whitespace-nowrap">
                  {stat.label}
                </span>
                <span
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg ${stat.iconBg} text-white flex items-center justify-center shrink-0`}
                >
                  <stat.icon className="text-xs sm:text-sm" />
                </span>
              </div>
              <p className={`text-lg sm:text-2xl lg:text-3xl font-bold tabular-nums leading-none ${stat.textCls}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <div className="card bg-white/90 border border-coffee-light shadow-sm rounded-2xl mb-5">
          <div className="card-body p-3.5 sm:p-5 flex flex-col sm:flex-row gap-3 sm:items-center">
            <div className="relative flex-1">
              <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-coffee-medium text-sm" />
              <input
                type="text"
                placeholder="Search by name, email, or message..."
                className="input input-bordered input-sm sm:input-md w-full pl-9 pr-8 bg-coffee-light/30 border-coffee-medium/40 text-coffee-dark rounded-xl"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-coffee-medium hover:text-coffee-dark"
                >
                  <FaTimes className="text-xs" />
                </button>
              )}
            </div>

            <div className="flex gap-1.5 flex-wrap">
              {['all', 'new', 'read', 'replied'].map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterStatus(key)}
                  className={`btn btn-xs sm:btn-sm rounded-lg capitalize ${
                    filterStatus === key
                      ? 'bg-coffee-brown text-white border-none'
                      : 'bg-coffee-light/60 text-coffee-dark border-none hover:bg-coffee-light'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {filteredMessages.length === 0 ? (
            <div className="card bg-white/90 border border-coffee-light rounded-2xl p-10 text-center">
              <FaEnvelope className="text-4xl text-coffee-medium/50 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-coffee-dark">No messages found</h3>
              <p className="text-sm text-coffee-medium mt-1">
                {searchQuery || filterStatus !== 'all'
                  ? 'Try adjusting your search or filter'
                  : 'No contact messages received yet'}
              </p>
            </div>
          ) : (
            filteredMessages.map((msg) => (
              <div
                key={msg._id}
                onClick={() => setSelectedMessage(msg)}
                className="card bg-white/90 border border-coffee-light hover:border-coffee-medium shadow-sm hover:shadow-coffee rounded-2xl cursor-pointer transition-all"
              >
                <div className="card-body p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-xl bg-coffee-brown text-white flex items-center justify-center shrink-0">
                        <FaUser className="text-sm" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-0.5">
                          <h3 className="font-bold text-coffee-dark text-sm sm:text-base truncate">
                            {msg.name}
                          </h3>
                          {getStatusBadge(msg.status)}
                        </div>
                        <p className="text-xs sm:text-sm font-medium text-coffee-brown truncate">
                          {msg.email}
                        </p>
                        <p className="text-sm text-coffee-dark/80 line-clamp-2 mt-1.5">
                          {msg.message}
                        </p>
                        <p className="text-xs text-coffee-medium flex items-center gap-1.5 mt-2">
                          <FaClock className="shrink-0" />
                          {formatDate(msg.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-coffee-light/60 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedMessage(msg)
                        }}
                        className="btn btn-sm flex-1 sm:flex-none btn-outline border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white gap-1.5"
                      >
                        <FaReply className="text-xs" />
                        View
                      </button>
                      {msg.status === 'new' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleMarkAsRead(msg._id)
                          }}
                          title="Mark as read"
                          className="btn btn-sm bg-blue-100 border-blue-200 text-blue-800 hover:bg-blue-200"
                        >
                          <FaEnvelopeOpen className="text-xs" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteMessage(msg._id)
                        }}
                        title="Delete message"
                        className="btn btn-sm bg-red-100 border-red-200 text-red-700 hover:bg-red-200"
                      >
                        <FaTrash className="text-xs" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <AdminModal
        isOpen={Boolean(selectedMessage)}
        onClose={() => setSelectedMessage(null)}
        title="Message Details"
        subtitle={selectedMessage ? `Received ${formatDate(selectedMessage.createdAt)}` : undefined}
        icon={<FaEnvelope />}
        maxWidthClass="max-w-2xl"
      >
        {selectedMessage && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 p-3.5 bg-coffee-light/40 rounded-xl">
              <div className="min-w-0">
                <p className="font-bold text-coffee-dark truncate">{selectedMessage.name}</p>
                <p className="text-sm text-coffee-brown truncate">{selectedMessage.email}</p>
              </div>
              {getStatusBadge(selectedMessage.status)}
            </div>

            <div>
              <h4 className="font-semibold text-coffee-dark text-sm mb-1.5">Message</h4>
              <div className="p-3.5 rounded-xl bg-gray-50 border border-coffee-light text-sm text-coffee-dark whitespace-pre-wrap">
                {selectedMessage.message}
              </div>
            </div>

            {selectedMessage.reply && (
              <div>
                <h4 className="font-semibold text-coffee-dark text-sm mb-1.5 flex items-center gap-1.5">
                  <FaCheckCircle className="text-green-600" />
                  Your Reply
                </h4>
                <div className="p-3.5 rounded-xl bg-green-50 border-l-4 border-green-500 text-sm text-green-900 whitespace-pre-wrap">
                  {selectedMessage.reply}
                  {selectedMessage.repliedAt && (
                    <p className="text-xs text-green-700 mt-2">
                      Replied on {formatDate(selectedMessage.repliedAt)}
                    </p>
                  )}
                </div>
              </div>
            )}

            {selectedMessage.status !== 'replied' && (
              <div className="space-y-2.5">
                <h4 className="font-semibold text-coffee-dark text-sm flex items-center gap-1.5">
                  <FaReply className="text-coffee-brown" />
                  Send Reply
                </h4>
                <textarea
                  className="textarea textarea-bordered w-full h-28 bg-coffee-light/20 border-coffee-medium/50 text-coffee-dark rounded-xl resize-none"
                  placeholder="Type your response here..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                />
                <div className="flex flex-col-reverse sm:flex-row gap-2 pt-1">
                  {selectedMessage.status === 'new' && (
                    <button
                      type="button"
                      onClick={() => handleMarkAsRead(selectedMessage._id)}
                      className="btn w-full sm:w-auto bg-blue-100 border-blue-200 text-blue-800 hover:bg-blue-200 rounded-xl"
                    >
                      <FaEnvelopeOpen className="mr-1.5" />
                      Mark as Read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSendReply}
                    disabled={!replyText.trim() || sendingReply}
                    className="btn w-full sm:flex-1 bg-coffee-brown hover:bg-coffee-dark border-none text-white rounded-xl"
                  >
                    {sendingReply ? (
                      <>
                        <span className="loading loading-spinner loading-xs" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <FaPaperPlane className="mr-1.5" />
                        Send Reply
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-coffee-light flex justify-end">
              <button
                type="button"
                onClick={() => handleDeleteMessage(selectedMessage._id)}
                className="btn btn-sm bg-red-100 border-red-200 text-red-700 hover:bg-red-200 rounded-xl"
              >
                <FaTrash className="mr-1.5 text-xs" />
                Delete Message
              </button>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  )
}