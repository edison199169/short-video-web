import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Check,
  Cloud,
  Crown,
  History,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { MEMBERSHIP_BENEFITS, type Membership, type MembershipPlan } from '@liuguang/shared';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { ModalShell } from './ModalShell';

const benefitIcons = [Cloud, RefreshCw, History, BadgeCheck, Sparkles, ShieldCheck];

export function MembershipModal() {
  const { membershipOpen, closeMembership, user, openAuth, notify } = useAuth();
  const [membership, setMembership] = useState<Membership | null>(user?.membership || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!membershipOpen) return;
    setMembership(user?.membership || null);
    setError('');
    if (!user) return;
    setLoading(true);
    api.membership().then(setMembership).catch((reason) => {
      setError(reason instanceof Error ? reason.message : '会员信息加载失败');
    }).finally(() => setLoading(false));
  }, [membershipOpen, user]);

  if (!membershipOpen) return null;
  const plan: MembershipPlan = membership?.active && membership.plan === 'PRO' ? 'PRO' : 'FREE';
  const benefits = MEMBERSHIP_BENEFITS[plan];

  return (
    <ModalShell title="流光会员中心" eyebrow="LIUGUANG PRO" onClose={closeMembership} className="membership-modal">
      <section className={`membership-hero ${plan === 'PRO' ? 'is-pro' : ''}`}>
        <div className="membership-crown"><Crown size={28} /></div>
        <div>
          <span>{plan === 'PRO' ? (membership?.trial ? 'PRO 体验会员' : 'PRO 会员') : '免费账户'}</span>
          <h3>{plan === 'PRO' ? '让每一份热爱，都有云端回响' : '升级 PRO，把灵感随身带走'}</h3>
          {plan === 'PRO' && membership?.expiresAt ? (
            <p>有效期至 {new Intl.DateTimeFormat('zh-CN', { dateStyle: 'long' }).format(new Date(membership.expiresAt))}</p>
          ) : (
            <p>新用户注册即享 7 天 PRO 试用，体验跨设备同步。</p>
          )}
        </div>
        <span className="membership-plan-mark">{plan}</span>
      </section>

      <div className="membership-benefit-grid">
        {benefits.map((benefit, index) => {
          const Icon = benefitIcons[index % benefitIcons.length];
          return (
            <div key={benefit.id} className="membership-benefit">
              <span><Icon size={19} /></span>
              <div><strong>{benefit.title}</strong><p>{benefit.description}</p></div>
              <Check size={15} className="benefit-check" />
            </div>
          );
        })}
      </div>

      {error && <p className="auth-error">{error}</p>}
      {loading && <p className="membership-loading">正在同步账户权益…</p>}

      <section className="membership-plans">
        <div className="membership-plan-card">
          <span>FREE</span><strong>免费</strong><p>游客也能浏览、点赞和收藏，数据保存在当前浏览器。</p>
        </div>
        <div className="membership-plan-card featured">
          <span>PRO</span><strong>¥--<small>/ 待定</small></strong><p>订阅支付尚未接入，当前不开放购买或自动续费，也不会产生扣款。</p>
          <button className="button button-primary" onClick={() => notify('支付渠道尚未接入；注册或使用体验账号即可演示 PRO 权益')}>了解正式版计划</button>
        </div>
      </section>

      {!user ? (
        <div className="membership-footer">
          <p>登录后可合并本机收藏，并在不同设备继续观看。</p>
          <button className="button button-primary" onClick={() => { closeMembership(); openAuth(); }}>登录 / 注册</button>
        </div>
      ) : (
        <div className="membership-footer signed-in">
          <span><ShieldCheck size={15} /> 已登录：{user.email || user.phone || '微信账户'}</span>
          <button className="button button-quiet" onClick={() => { closeMembership(); notify('云端互动数据会在操作后自动同步'); }}>完成</button>
        </div>
      )}
    </ModalShell>
  );
}
