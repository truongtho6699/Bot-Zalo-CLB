import React from 'react';
import { GENDER_LABEL } from '../lib/format';
import { useSession } from '../lib/session';

export type Card = {
  member_code: string; age: number | null; birth_year: number | null; gender: string; province_code: string; ward_code: string;
  job_group: string; bio: string; photo_mode: 'blur' | 'light' | 'public'; photo_url: string; same_province: boolean; score?: number;
};

const MODE_TAG: Record<string, string> = { blur: 'Ảnh mờ', light: 'Mờ nhẹ', public: 'Ảnh công khai' };

export function ProfileCard({ card, onClick, footer }: { card: Card; onClick?: () => void; footer?: React.ReactNode }) {
  const { label } = useSession();
  return (
    <div className="pcard" onClick={onClick}>
      <div className="ph" style={{ backgroundImage: card.photo_url ? `url(${card.photo_url})` : undefined }}>
        <span className="tag badge gray">{MODE_TAG[card.photo_mode] || ''}</span>
      </div>
      <div className="bd">
        <div className="t">#{card.member_code} · {card.age ?? '?'} tuổi</div>
        <div className="small">{GENDER_LABEL[card.gender] || ''} · {label('province', card.province_code) || 'Chưa rõ nơi ở'}</div>
        {card.job_group && <div className="small">{label('job_group', card.job_group)}</div>}
        {card.score !== undefined && <div className="small">Hợp {card.score}%</div>}
        {footer}
      </div>
    </div>
  );
}
