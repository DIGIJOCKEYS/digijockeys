'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Eye, EyeOff, LockKeyhole, Mail, ArrowRight, Loader2, AlertCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('Isi email dan password dulu.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Alamat email tidak lengkap.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) return setError(error.code === 'invalid_credentials' ? 'Email atau password salah.' : 'Belum bisa masuk. Periksa koneksi internet, lalu coba lagi.');
      const { data: profile, error: profileError } = await supabase.from('profiles').select('id').eq('id', data.user.id).maybeSingle();
      if (profileError) throw profileError;
      if (!profile) {
        await supabase.auth.signOut();
        return setError('Akun ini bukan akun administrator.');
      }
      router.replace('/admin');
      router.refresh();
    } catch {
      setError('Belum bisa masuk. Periksa koneksi internet, lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-5">
      {/* Email */}
      <div className="space-y-2">
        <Label htmlFor="email" className="text-sm font-medium text-foreground">
          Email
        </Label>

        <div className="relative">
          <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />

          <Input
            id="email"
            type="email"
            placeholder="admin@digijockeys.com"
            autoComplete="username"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError('');
            }}
            disabled={loading}
            className="h-12 rounded-xl border-border bg-background/60 pl-11 text-sm transition-all placeholder:text-muted-foreground/60 focus-visible:border-[#39766D] focus-visible:ring-[#39766D]/20"
          />
        </div>
      </div>

      {/* Password */}
      <div className="space-y-2">
        <Label htmlFor="password" className="text-sm font-medium text-foreground">
          Password
        </Label>

        <div className="relative">
          <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />

          <Input
            id="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Password Anda"
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError('');
            }}
            disabled={loading}
            className="h-12 rounded-xl border-border bg-background/60 pl-11 pr-12 text-sm transition-all placeholder:text-muted-foreground/60 focus-visible:border-[#39766D] focus-visible:ring-[#39766D]/20"
          />

          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            disabled={loading}
            aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Submit */}
      <Button
        type="submit"
        disabled={loading}
        className={cn(
          'group h-12 w-full rounded-xl bg-[#1B4242] text-sm font-semibold text-white shadow-lg shadow-[#1B4242]/10 transition-all duration-300',
          'hover:bg-[#285B58] hover:shadow-[#1B4242]/20',
          'disabled:cursor-not-allowed disabled:opacity-70',
        )}
      >
        {loading ? (
          <>
            <Loader2 size={18} className="mr-2 animate-spin" />
            Sedang masuk…
          </>
        ) : (
          <>
            Masuk
            <ArrowRight size={18} className="ml-2 transition-transform duration-300 group-hover:translate-x-1" />
          </>
        )}
      </Button>
    </form>
  );
}
