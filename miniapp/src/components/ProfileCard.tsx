import React from 'react';
import { GENDER_LABEL } from '../lib/format';
import { useSession } from '../lib/session';

export type Card = {
  member_code: string; age: number | null; birth_year: number | null; gender: string; province_code: string; ward_code: string; ward_label?: string;
  job_group: string; bio: string; photo_mode: 'blur' | 'light' | 'public'; photo_url: string; same_province: boolean; score?: number;
};

const MODE_TAG: Record<string, string> = { blur: 'Ảnh mờ', light: 'Mờ nhẹ', public: 'Ảnh công khai' };

export function ProfileCard({ card, onClick, footer }: { card: Card; onClick?: () => void; footer?: React.ReactNode }) {
  const { label } = useSession();
  return (
    <div className="pcard" onClick={onClick}>
      {card.photo_url
        ? <div className="ph" style={{ backgroundImage: `url(${card.photo_url})` }}><span className="tag badge gray">{MODE_TAG[card.photo_mode] || ''}</span></div>
        : <div className="ph nophoto">
            <svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="var(--brand-300)" /><path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" fill="var(--brand-300)" /></svg>
            Chưa có ảnh
          </div>}
      <div className="bd">
        <div className="t">#{card.member_code} · {card.age ?? '?'} tuổi</div>
        <div className="small">{GENDER_LABEL[card.gender] || ''} · {card.ward_label || label('province', card.province_code) || 'Chưa rõ nơi ở'}</div>
        {card.job_group && <div className="small">{label('job_group', card.job_group)}</div>}
        {card.bio && <div className="bio">{card.bio}</div>}
        {card.score !== undefined && <div className="small">Hợp {card.score}%</div>}
        {footer}
      </div>
    </div>
  );
}
