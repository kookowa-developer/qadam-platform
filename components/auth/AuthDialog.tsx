'use client'

import { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useI18n } from '@/lib/i18n'
import { LoginForm } from './LoginForm'
import { RegisterForm } from './RegisterForm'

export type AuthTab = 'login' | 'register'

interface AuthDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultTab?: AuthTab
}

export function AuthDialog({ open, onOpenChange, defaultTab = 'login' }: AuthDialogProps) {
  const { t } = useI18n()
  const [tab, setTab] = useState<AuthTab>(defaultTab)

  useEffect(() => {
    if (open) setTab(defaultTab)
  }, [open, defaultTab])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border border-border bg-popover/95 p-5 backdrop-blur-xl sm:max-w-md sm:p-6">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">
            {tab === 'login' ? t.auth.dialogLoginTitle : t.auth.dialogRegisterTitle}
          </DialogTitle>
          <DialogDescription>
            {tab === 'login' ? t.auth.subtitleLogin : t.auth.subtitleRegister}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(value) => setTab(value as AuthTab)}>
          <TabsList className="mb-4 grid w-full grid-cols-2">
            <TabsTrigger value="login">{t.auth.titleLogin}</TabsTrigger>
            <TabsTrigger value="register">{t.auth.titleRegister}</TabsTrigger>
          </TabsList>
          <TabsContent value="login">
            <LoginForm onSuccess={() => onOpenChange(false)} />
          </TabsContent>
          <TabsContent value="register">
            <RegisterForm onSuccess={() => onOpenChange(false)} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
