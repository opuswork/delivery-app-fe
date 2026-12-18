"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { updatePhone } from "@/lib/api/auth";
import { ApiError } from "@/lib/api-client";
import { formatPhone, PHONE_PATTERN } from "@/lib/phone";
import type { AuthUser } from "@/types/auth";

interface PhoneRegisterDialogProps {
  open: boolean;
  onSaved: (user: AuthUser) => void;
  onLater: () => void;
}

/**
 * Asks once for the phone number, so the usage dashboard can tell whose
 * device each account is. "나중에" asks again the next time the app starts.
 */
export function PhoneRegisterDialog({ open, onSaved, onLater }: PhoneRegisterDialogProps) {
  const [value, setValue] = useState("010-");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const digits = value.replace(/\D/g, "");
  const valid = PHONE_PATTERN.test(digits);

  async function save() {
    if (!valid || saving) return;
    setSaving(true);
    setError(null);
    try {
      onSaved(await updatePhone(digits));
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "저장하지 못했습니다.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onLater()}>
      <DialogContent showCloseButton={false} className="gap-5 rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-slate-900">휴대전화번호 입력</DialogTitle>
          <DialogDescription className="text-base text-slate-600">
            처음 한 번만 입력하면 됩니다. 앱 사용 현황을 확인하는 데에만 사용합니다.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
          className="flex flex-col gap-2"
        >
          <Input
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            aria-label="휴대전화번호"
            aria-invalid={error !== null}
            placeholder="010-1234-5678"
            value={value}
            onChange={(event) => {
              setError(null);
              setValue(formatPhone(event.target.value));
            }}
            className="h-14 rounded-xl text-center text-2xl font-semibold tracking-wider md:text-2xl"
          />
          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : null}
        </form>
        <DialogFooter className="flex-row gap-2">
          <Button
            variant="outline"
            onClick={onLater}
            className="h-12 flex-1 rounded-xl text-base"
          >
            나중에
          </Button>
          <Button
            onClick={() => void save()}
            disabled={!valid || saving}
            className="h-12 flex-1 rounded-xl bg-brand-blue text-base text-white"
          >
            {saving ? "저장 중…" : "저장"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
