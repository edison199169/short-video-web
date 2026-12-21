import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Mail,
  MessageCircle,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type { AuthSession } from '@liuguang/shared';
import { useAuth } from '../context/AuthContext';
import { api, ApiError, API_BASE } from '../lib/api';
import { ModalShell } from './ModalShell';

type Mode = 'code' | 'password' | 'register';
type Channel = 'email' | 'phone';

export function AuthModal() {
  const { authOpen, closeAuth, completeLogin, providers, notify } = useAuth();
  const [mode, setMode] = useState<Mode>('code');
  const [channel, setChannel] = useState<Channel>('email');
  const [target, setTarget] = useState('');
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [termsOpen, setTermsOpen] = useState(false);
  const popupRef = useRef<Window | null>(null);

  useEffect(() => {
    if (!authOpen) return;
    setError('');
    setInfo('');
  }, [authOpen, mode]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  useEffect(() => {
    if (!authOpen) return;
    const onMessage = (event: MessageEvent) => {
      let apiOrigin: string;
      try { apiOrigin = new URL(API_BASE, window.location.origin).origin; } catch { return; }
      if (event.origin !== apiOrigin) return;
      const data = event.data as { type?: string; session?: AuthSession; error?: string };
      if (data?.type === 'liuguang:wechat-success' && data.session?.accessToken) {
        popupRef.current?.close();
        completeLogin(data.session);
      }
      if (data?.type === 'liuguang:wechat-error') {
        setError(data.error || '微信登录失败');
        popupRef.current?.close();
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [authOpen, completeLogin]);

  if (!authOpen) return null;

  const getErrorMessage = (reason: unknown) => reason instanceof Error ? reason.message : '操作未完成，请稍后重试';

  const sendCode = async () => {
    if (!target.trim()) {
      setError(channel === 'email' ? '请先输入邮箱' : '请先输入手机号');
      return;
    }
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const result = await api.sendCode(channel, target.trim());
      setCountdown(result.retryAfter || 60);
      if (result.devCode) {
        setCode(result.devCode);
        setInfo(`开发环境未连接短信/邮件服务，测试验证码：${result.devCode}`);
      } else {
        setInfo('验证码已发送，请注意查收，5 分钟内有效。');
      }
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async (event: FormEvent) => {
    event.preventDefault();
    if (!accepted) {
      setError('请先阅读并同意用户协议与隐私政策；首次验证码登录将自动注册。');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const session = await api.loginCode(channel, target.trim(), code.trim(), accepted);
      completeLogin(session);
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };

  const submitPassword = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const session = mode === 'login'
        ? await api.loginPassword(email.trim(), password)
        : await api.register(email.trim(), password, nickname.trim(), accepted);
      completeLogin(session);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 409 && mode === 'register') {
        setError('该邮箱已注册，正在为你切换到登录');
        setMode('password');
      } else {
        setError(getErrorMessage(reason));
      }
    } finally {
      setBusy(false);
    }
  };

  const demoLogin = async () => {
    setBusy(true);
    setError('');
    try {
      completeLogin(await api.loginPassword('demo@liuguang.local', 'liuguang123'));
    } catch (reason) {
      setError(`${getErrorMessage(reason)}。体验账号需先执行 npm run db:seed。`);
    } finally {
      setBusy(false);
    }
  };

  const startWechat = async () => {
    setError('');
    const popup = window.open('about:blank', 'liuguang-wechat-login', 'width=640,height=760,resizable=yes');
    popupRef.current = popup;
    if (!popup) {
      setError('浏览器拦截了登录窗口，请允许弹窗后重试');
      return;
    }
    popup.document.write('<body style="background:#161823;color:#fff;font-family:sans-serif;display:grid;place-items:center"><p>正在连接微信…</p></body>');
    try {
      const { url } = await api.wechatAuthorize(window.location.origin);
      popup.location.href = url;
    } catch (reason) {
      popup.close();
      setError(getErrorMessage(reason));
    }
  };

  const devWechat = async () => {
    setBusy(true);
    setError('');
    try {
      completeLogin(await api.devWechat());
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setError('');
    setInfo('');
    setCode('');
  };

  return (
    <ModalShell title={mode === 'register' ? '创建流光账户' : '登录流光'} eyebrow="WELCOME TO LIUGUANG" onClose={closeAuth} className="auth-modal">
      <p className="auth-subtitle">登录后同步收藏、关注与观看历史，解锁更多会员权益。</p>

      <div className="auth-tabs" role="tablist" aria-label="登录方式">
        <button role="tab" aria-selected={mode !== 'password' || mode === 'code'} className={mode === 'code' ? 'active' : ''} onClick={() => switchMode('code')}>验证码登录</button>
        <button role="tab" aria-selected={mode === 'password'} className={mode === 'password' ? 'active' : ''} onClick={() => switchMode('password')}>密码登录</button>
        <button role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'active' : ''} onClick={() => switchMode('register')}>注册</button>
      </div>

      {mode === 'code' && (
        <form className="auth-form" onSubmit={submitCode}>
          <div className="auth-channel-switch">
            <button type="button" className={channel === 'email' ? 'active' : ''} onClick={() => { setChannel('email'); setError(''); }}><Mail size={15} /> 邮箱</button>
            <button type="button" className={channel === 'phone' ? 'active' : ''} onClick={() => { setChannel('phone'); setError(''); }}><Smartphone size={15} /> 手机号</button>
          </div>
          <label className="auth-field">
            <span>{channel === 'email' ? '邮箱地址' : '手机号'}</span>
            <input
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              type={channel === 'email' ? 'email' : 'tel'}
              autoComplete={channel === 'email' ? 'email' : 'tel'}
              placeholder={channel === 'email' ? 'you@example.com' : '中国大陆手机号，或 +86…'}
              required
            />
          </label>
          <label className="auth-field">
            <span>验证码</span>
            <div className="auth-code-row">
              <input value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="6 位验证码" required />
              <button type="button" className="button button-secondary" disabled={busy || countdown > 0} onClick={sendCode}>
                {countdown > 0 ? `${countdown}s 后重发` : '获取验证码'}
              </button>
            </div>
          </label>
          <TermsCheck accepted={accepted} onChange={setAccepted} onOpen={() => setTermsOpen((open) => !open)} />
          {info && <p className="auth-notice">{info}</p>}
          <button className="button button-primary auth-submit" type="submit" disabled={busy || code.length !== 6}>
            {busy ? '请稍候…' : '登录 / 自动注册'} <ArrowRight size={17} />
          </button>
        </form>
      )}

      {mode === 'password' && (
        <form className="auth-form" onSubmit={submitPassword}>
          <label className="auth-field"><span>邮箱地址</span><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>
          <label className="auth-field">
            <span>密码</span>
            <div className="auth-password-row">
              <input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="输入密码" required />
              <button type="button" onClick={() => setShowPassword((show) => !show)} aria-label={showPassword ? '隐藏密码' : '显示密码'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </div>
          </label>
          <button className="button button-primary auth-submit" type="submit" disabled={busy || !email || !password}>
            {busy ? '登录中…' : '登录'} <ArrowRight size={17} />
          </button>
          <button type="button" className="auth-demo-link" onClick={demoLogin} disabled={busy}>使用本地体验账号一键登录</button>
        </form>
      )}

      {mode === 'register' && (
        <form className="auth-form" onSubmit={submitPassword}>
          <label className="auth-field"><span>昵称（选填）</span><input value={nickname} onChange={(event) => setNickname(event.target.value)} maxLength={24} placeholder="给自己取个名字" /></label>
          <label className="auth-field"><span>邮箱地址</span><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>
          <label className="auth-field">
            <span>设置密码</span>
            <div className="auth-password-row">
              <input type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} maxLength={72} placeholder="至少 8 位，包含字母和数字" required />
              <button type="button" onClick={() => setShowPassword((show) => !show)} aria-label={showPassword ? '隐藏密码' : '显示密码'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </div>
          </label>
          <TermsCheck accepted={accepted} onChange={setAccepted} onOpen={() => setTermsOpen((open) => !open)} />
          <button className="button button-primary auth-submit" type="submit" disabled={busy || !accepted || password.length < 8}>
            {busy ? '创建中…' : '注册并领取 7 天 PRO'} <ArrowRight size={17} />
          </button>
        </form>
      )}

      {error && <p className="auth-error" role="alert">{error}</p>}

      {termsOpen && (
        <div className="auth-terms-panel">
          <ShieldCheck size={17} />
          <p>本应用为功能演示。账户资料与互动数据会保存到本地 MySQL；不会向第三方出售个人信息。微信、邮件和短信仅用于登录验证。正式上线前请补充完整的服务协议、隐私政策、个人信息清单与注销流程。</p>
        </div>
      )}

      <div className="auth-divider"><span>或使用微信</span></div>
      <div className="auth-wechat-row">
        <button type="button" className="wechat-login-button" onClick={startWechat} disabled={!providers.web} title={!providers.web ? '配置 WECHAT_WEB_APP_ID 后可用' : undefined}>
          <MessageCircle size={19} /> 微信扫码登录
        </button>
        {providers.devLogin && (
          <button type="button" className="wechat-dev-button" onClick={devWechat} disabled={busy}>微信体验</button>
        )}
      </div>
      {!providers.web && !providers.devLogin && <p className="auth-provider-hint">微信登录需先在后端配置开放平台应用；也可使用邮箱或手机号。</p>}
      <p className="auth-guest-note" onClick={() => { closeAuth(); notify('已继续游客模式，互动数据保存在当前浏览器'); }}>暂不登录，继续逛逛 →</p>
    </ModalShell>
  );
}

function TermsCheck({ accepted, onChange, onOpen }: { accepted: boolean; onChange: (value: boolean) => void; onOpen: () => void }) {
  return (
    <label className="auth-terms-check">
      <input type="checkbox" checked={accepted} onChange={(event) => onChange(event.target.checked)} />
      <span className={`fake-checkbox ${accepted ? 'checked' : ''}`}>{accepted && <Check size={12} />}</span>
      <span>我已阅读并同意</span>
      <button type="button" onClick={(event) => { event.preventDefault(); onOpen(); }}>《用户协议与隐私政策》</button>
    </label>
  );
}
