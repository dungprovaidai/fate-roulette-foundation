import { useEffect, useRef, useState } from 'react';
import { BATCHES, characterRecords, studioCharacters, type PreviewProps, type StudioCharacter } from './catalog';
import { characterImage } from './images';
import './studio.css';

const expressionLabels: Record<string, string> = {
  neutral: 'Bình thường', angry: 'Giận dữ', fearful: 'Sợ hãi', confident: 'Tự tin',
  surprised: 'Ngạc nhiên', exhausted: 'Kiệt sức', injured: 'Bị thương',
};
const weaponLabels: Record<string, string> = {
  drawn: 'Cầm vũ khí', sheathed: 'Cất vũ khí', stowed: 'Cất vũ khí',
  hidden: 'Ẩn vũ khí', none: 'Không vũ khí', absent: 'Không vũ khí', alt: 'Vũ khí phụ',
};

function Preview({ character: c }: { character: StudioCharacter }) {
  const [mode, setMode] = useState<'live' | 'portrait' | 'design-sheet'>('live');
  const [clip, setClip] = useState(c.defaultClip);
  const [ability, setAbility] = useState<string | null>(null);
  const [playing, setPlaying] = useState(true);
  const [frame, setFrame] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [view, setView] = useState(40);
  const [zoom, setZoom] = useState(1);
  const [expression, setExpression] = useState('neutral');
  const [weapon, setWeapon] = useState(c.weapons[0]);
  const [damage, setDamage] = useState(0);
  const [lighting, setLighting] = useState<'cinematic' | 'neutral'>('cinematic');
  const [showRig, setShowRig] = useState(false);
  const clock = useRef(0);
  const record = characterRecords.get(c.id)!;
  const active = ability ? c.abilities.find((a) => a.id === ability)! : c.clips.find((x) => x.id === clip)!;

  useEffect(() => {
    if (!playing || mode !== 'live') return;
    let raf = 0, last = performance.now(), painted = last;
    const tick = (now: number) => {
      clock.current = (clock.current + Math.min(0.1, (now - last) / 1000) * 30 * speed) % (active.frames + (ability ? 30 : 0));
      last = now;
      if (now - painted >= 1000 / 30) { setFrame(clock.current); painted = now; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, active.frames, ability, mode]);

  const seek = (f: number) => { clock.current = f; setFrame(f); };
  const props: PreviewProps = { frame, clip, ability, view, zoom, expression, weapon, damage, lighting, showRig };
  const portrait = characterImage(c.id, 'portrait');
  const sheet = characterImage(c.id, 'design-sheet');
  return <div className="character-workspace">
    <section className="preview-column">
      <div className="character-heading">
        <div><p className="eyebrow">{BATCHES[c.batch]}</p><h1>{record.nameVi || record.name}</h1><p className="muted">{record.name} · {record.roles.includes('hunter') ? 'Kẻ săn đuổi' : 'Người bảo hộ'}</p></div>
        <span className="draft-badge">Bản đề xuất · v001</span>
      </div>
      <div className="preview-tabs" aria-label="Chế độ xem">
        {([['live', 'Chuyển động'], ['portrait', 'Chân dung'], ['design-sheet', 'Bản thiết kế']] as const).map(([id, label]) => <button key={id} aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>)}
        <a href={mode === 'design-sheet' ? sheet : portrait} download={`${c.id}-${mode === 'design-sheet' ? 'design-sheet' : 'portrait'}.png`}>Tải ảnh ↓</a>
      </div>
      <div className={`character-stage ${mode === 'design-sheet' ? 'sheet-stage' : ''}`} data-testid="character-stage" data-character={c.id} data-frame={Math.floor(frame)}>
        {mode === 'live' ? c.render(props) : <img src={mode === 'portrait' ? portrait : sheet} alt={`${mode === 'portrait' ? 'Chân dung' : 'Bản thiết kế'} ${record.nameVi || record.name}`} />}
      </div>
      {mode === 'live' && <div className="playback">
        <button aria-label={playing ? 'Tạm dừng' : 'Phát'} onClick={() => setPlaying(!playing)}>{playing ? 'Ⅱ' : '▶'}</button>
        <input aria-label="Khung hình" type="range" min="0" max={active.frames} step="0.1" value={Math.min(frame, active.frames)} onChange={(e) => { setPlaying(false); seek(+e.target.value); }} />
        <span>{(Math.min(frame, active.frames) / 30).toFixed(1)} / {(active.frames / 30).toFixed(1)}s</span>
        <select aria-label="Tốc độ phát" value={speed} onChange={(e) => setSpeed(+e.target.value)}>{[0.25, 0.5, 1, 2].map((n) => <option key={n} value={n}>{n}×</option>)}</select>
      </div>}
      <p className="preview-note">Thiết kế đang chờ duyệt. Ảnh xem trước không mở khóa chân dung trên vòng quay và không ghi nhận đã xuất hiện trong tập phim.</p>
    </section>
    <aside className="controls-panel" aria-label="Điều khiển nhân vật">
      <label>Chuyển động<select aria-label="Chuyển động" value={clip} onChange={(e) => { setClip(e.target.value); setAbility(null); seek(0); setPlaying(true); }}>{c.clips.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
      <fieldset><legend>Kỹ năng đặc trưng</legend><div className="ability-buttons">
        {c.abilities.map((a) => <button key={a.id} aria-pressed={ability === a.id} onClick={() => { setAbility(ability === a.id ? null : a.id); seek(0); setPlaying(true); setMode('live'); }}>{a.label}</button>)}
      </div></fieldset>
      <fieldset><legend>Góc nhìn</legend><div className="view-buttons">{[['Trước', 0], ['¾', 40], ['Bên', 90], ['Sau', 180]].map(([name, angle]) => <button key={name} aria-pressed={view === angle} onClick={() => setView(Number(angle))}>{name}</button>)}</div>
        <label className="range-label">Xoay <span>{view}°</span><input aria-label="Xoay" type="range" min="-180" max="180" value={view} onChange={(e) => setView(+e.target.value)} /></label>
        <label className="range-label">Thu phóng <span>{zoom.toFixed(1)}×</span><input aria-label="Thu phóng" type="range" min="0.5" max="2.5" step="0.05" value={zoom} onChange={(e) => setZoom(+e.target.value)} /></label>
      </fieldset>
      <label>Biểu cảm<select aria-label="Biểu cảm" value={expression} onChange={(e) => setExpression(e.target.value)}>{c.expressions.map((x) => <option key={x} value={x}>{expressionLabels[x] || x}</option>)}</select></label>
      <label>Vũ khí<select aria-label="Vũ khí" value={weapon} onChange={(e) => setWeapon(e.target.value)}>{c.weapons.map((x) => <option key={x} value={x}>{weaponLabels[x] || x}</option>)}</select></label>
      <label>Ánh sáng<select aria-label="Ánh sáng" value={lighting} onChange={(e) => setLighting(e.target.value as typeof lighting)}><option value="cinematic">Điện ảnh</option><option value="neutral">Trung tính</option></select></label>
      <label className="range-label">Thương tích <span>{Math.round(damage * 100)}%</span><input aria-label="Thương tích" type="range" min="0" max="1" step="0.05" value={damage} onChange={(e) => setDamage(+e.target.value)} /></label>
      <label className="checkbox-label"><input type="checkbox" checked={showRig} onChange={(e) => setShowRig(e.target.checked)} />Hiện khung xương & điểm nối</label>
      <div className="character-lore"><p className="eyebrow">Hồ sơ nhân vật</p><p>{record.origin}</p><p>{record.proposedVisual?.description || record.visual.description}</p></div>
    </aside>
  </div>;
}

export default function CharacterStudio() {
  const [id, setId] = useState(studioCharacters[0].id);
  const [query, setQuery] = useState('');
  const [batch, setBatch] = useState('all');
  const [role, setRole] = useState('all');
  const current = studioCharacters.find((c) => c.id === id)!;
  const normalize = (s: string) => s.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const filtered = studioCharacters.filter((c) => {
    const record = characterRecords.get(c.id)!;
    return (batch === 'all' || c.batch === batch) && (role === 'all' || record.roles.includes(role)) && normalize([record.name, record.nameVi, c.id, ...record.aliases].join(' ')).includes(normalize(query));
  });
  return <div className="character-studio">
    <div className="studio-toolbar">
      <div><p className="eyebrow">Thư viện nhân vật</p><strong>{studioCharacters.length} nhân vật · {Object.keys(BATCHES).length} bộ</strong></div>
      <input type="search" aria-label="Tìm nhân vật" placeholder="Tìm tên nhân vật…" value={query} onChange={(e) => setQuery(e.target.value)} />
      <select aria-label="Lọc bộ nhân vật" value={batch} onChange={(e) => setBatch(e.target.value)}><option value="all">Tất cả bộ nhân vật</option>{Object.entries(BATCHES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
      <select aria-label="Lọc vai trò" value={role} onChange={(e) => setRole(e.target.value)}><option value="all">Tất cả vai trò</option><option value="hunter">Kẻ săn đuổi</option><option value="protector">Người bảo hộ</option></select>
    </div>
    <div className="studio-layout">
      <nav className="character-list" aria-label="Danh sách nhân vật">
        {filtered.map((c) => {
          const record = characterRecords.get(c.id)!;
          return <button key={c.id} data-character-id={c.id} aria-pressed={id === c.id} onClick={() => setId(c.id)}>
            <img src={characterImage(c.id, 'portrait')} alt="" loading="lazy" /><span><strong>{record.nameVi || record.name}</strong><small>{record.roles.includes('hunter') ? 'Kẻ săn đuổi' : 'Người bảo hộ'}</small></span>
          </button>;
        })}
        {filtered.length === 0 && <p className="muted">Không tìm thấy nhân vật phù hợp.</p>}
      </nav>
      <Preview key={current.id} character={current} />
    </div>
  </div>;
}
