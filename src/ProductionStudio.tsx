import { useMemo, useState } from 'react';
import { Player } from '@remotion/player';
import { EpisodeTemplate } from '../engine/episode/EpisodeTemplate';
import { buildShowcase } from '../production/showcase/showcase';
import { WheelLab } from '../production/labs/WheelLab';
import { RigLab } from '../production/labs/RigLab';
import { fixtureRegistry, registry } from '../engine/registry/registry';
import { buildPool, createSnapshot, deriveRevealMap } from '../engine/registry/roulette';
import { registerBundledAssets } from '../engine/assets';

const audio = import.meta.glob<string>('../assets/audio/showcase/*.wav', { eager: true, query: '?url', import: 'default' });
registerBundledAssets(Object.fromEntries(Object.entries(audio).map(([path, url]) => [path.slice(3), url])));

type Tab = 'showcase' | 'hunter' | 'protector' | 'rig';
const TABS: { id: Tab; label: string; sub: string }[] = [
  { id: 'showcase', label: 'Showcase', sub: '89s · all systems' },
  { id: 'hunter', label: 'Wheel I', sub: 'Umbral Maw' },
  { id: 'protector', label: 'Wheel II', sub: 'Celestial Aegis' },
  { id: 'rig', label: 'Rig lab', sub: 'poses' },
];
const SYSTEMS = [
  ['Wheels', 'engine/wheels · snapshot-driven, portrait or silhouette, deterministic spin + SFX ticks'],
  ['Rigs', 'engine/rig · IK humanoid + serpent + wraith, pose-history cloth'],
  ['Motion', 'engine/motion · locomotion, combat, hit-stop, pursuit, clip tracks'],
  ['Environments', 'engine/environments · alley, forest, temple parallax'],
  ['Camera & VFX', 'engine/camera, engine/vfx · rain, fog, light cones, lightning, runes'],
  ['Audio & subtitles', 'engine/audio, engine/subtitles · cue sheets, ducking, draft/measured timing'],
  ['Sequences', 'engine/sequences · opening, reveal, cliffhanger, ending'],
  ['Episode template', 'engine/episode · JSON production → video'],
];

export default function ProductionStudio() {
  const [tab, setTab] = useState<Tab>('showcase');
  const [fixture, setFixture] = useState(false);
  const showcase = useMemo(() => buildShowcase(), []);
  const reg = fixture ? fixtureRegistry() : registry;
  const reveal = useMemo(() => deriveRevealMap(reg.episodes), [reg]);
  const pools = reg.config.wheelRoles.map((role) => ({ role, entries: buildPool(role, reg.characters, reg.episodes, reg.config) }));
  const snap = useMemo(() => createSnapshot(reg, { episodeId: fixture ? 'fixture' : 'preview', mode: 'scripted', selection: { hunter: ['dullahan'], protector: [fixture ? 'thor' : 'thay-phap'] } }), [reg, fixture]);

  const cfg = {
    showcase: { component: EpisodeTemplate as any, dur: showcase.total, props: { production: showcase.production, snapshot: showcase.snapshot, characters: showcase.characters, audio: true, tags: true } },
    hunter: { component: WheelLab as any, dur: 480, props: { role: 'hunter', fixture } },
    protector: { component: WheelLab as any, dur: 480, props: { role: 'protector', fixture } },
    rig: { component: RigLab as any, dur: 120, props: { t0: 0 } },
  }[tab];

  return (
    <div className="min-h-screen bg-[#07060d] text-zinc-200" style={{ backgroundImage: 'radial-gradient(ellipse at 20% 0%, #2a0c22 0%, transparent 50%), radial-gradient(ellipse at 90% 30%, #0c1a4a 0%, transparent 45%)' }}>
      <header className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4 px-6 pt-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.4em] text-rose-400">Shared production kit · v1.0</p>
          <h1 className="mt-1 font-serif text-4xl font-black tracking-wide text-amber-100 md:text-5xl">FATE ROULETTE</h1>
          <p className="mt-1 text-sm text-zinc-400">Remotion · React · code-driven 2D/2.5D · 1080×1920 @ 30 fps</p>
        </div>
        <a href="#characters" className="rounded-full border border-amber-300/40 bg-amber-300/10 px-5 py-2 text-sm font-semibold text-amber-200 transition hover:bg-amber-300/20">Thư viện nhân vật →</a>
      </header>

      <main className="mx-auto grid max-w-7xl gap-8 px-6 py-8 lg:grid-cols-[400px_1fr]">
        <section>
          <div className="mb-3 flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} className={`rounded-xl border px-3 py-2 text-left text-xs transition ${tab === t.id ? 'border-amber-300/60 bg-amber-300/15 text-amber-100' : 'border-white/10 bg-white/5 text-zinc-400 hover:bg-white/10'}`}>
                <div className="font-bold">{t.label}</div>
                <div className="opacity-70">{t.sub}</div>
              </button>
            ))}
          </div>
          <div className="mx-auto w-[360px] overflow-hidden rounded-[34px] border-[6px] border-zinc-800 bg-black shadow-2xl shadow-rose-900/30">
            <Player key={tab + fixture} component={cfg.component} inputProps={cfg.props} durationInFrames={cfg.dur} fps={30} compositionWidth={1080} compositionHeight={1920} style={{ width: 348, height: 619 }} controls loop clickToPlay acknowledgeRemotionLicense />
          </div>
          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-zinc-400">
            <input type="checkbox" checked={fixture} onChange={(e) => setFixture(e.target.checked)} className="mt-0.5 accent-amber-400" />
            <span>
              <b className="text-zinc-200">Test fixture: simulate published history.</b> Marks four characters as previously revealed (with placeholder portraits) so canonical-portrait rendering can be verified. Never touches <code>data/</code>.
            </span>
          </label>
        </section>

        <section className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h2 className="font-serif text-xl font-bold text-amber-100">Live character registry → wheel pools</h2>
            <p className="mt-1 text-xs text-zinc-400">
              Read from <code>data/</code> ({reg.characters.length} records, {reg.episodes.length} episodes). A portrait appears only after a <b>published</b> part with <code>visuallyRevealed: true</code> and an approved portrait.
              {snap.issues.length === 0 ? <span className="ml-1 text-emerald-400">Snapshot valid · 0 issues.</span> : <span className="ml-1 text-rose-400">{snap.issues.length} issue(s).</span>}
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {pools.map((p) => (
                <div key={p.role} className="rounded-xl border border-white/10 bg-black/30 p-3">
                  <div className={`mb-2 text-xs font-bold uppercase tracking-[0.25em] ${p.role === 'hunter' ? 'text-rose-400' : 'text-amber-300'}`}>{p.role} pool · {p.entries.length}</div>
                  <ul className="space-y-1.5">
                    {p.entries.map((e) => {
                      const c = reg.characters.find((x) => x.id === e.characterId)!;
                      const chosen = snap.snapshot.wheels.find((w) => w.role === p.role)?.selectedIds.includes(e.characterId);
                      return (
                        <li key={e.characterId} className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-3 py-1.5 text-sm">
                          <span className="truncate">{c.nameVi} <span className="text-xs text-zinc-500">· {c.id}</span></span>
                          <span className="flex shrink-0 items-center gap-1.5">
                            {chosen && <span className="rounded bg-amber-300/20 px-1.5 text-[10px] font-bold text-amber-200">SELECTED</span>}
                            <span className={`rounded px-1.5 text-[10px] font-bold ${e.visibility === 'portrait' ? 'bg-emerald-400/20 text-emerald-300' : 'bg-zinc-700/60 text-zinc-400'}`}>{e.visibility === 'portrait' ? `PORTRAIT v${e.visualVersion}` : 'SILHOUETTE'}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-zinc-500">Revealed: {reveal.size} · protagonist <code>viewer</code> excluded from both pools · weights {reg.config.defaultWeight} (unchanged).</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h2 className="font-serif text-xl font-bold text-amber-100">Reusable systems</h2>
            <dl className="mt-3 grid gap-x-6 gap-y-2 md:grid-cols-2">
              {SYSTEMS.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs font-bold uppercase tracking-widest text-rose-300">{k}</dt>
                  <dd className="text-xs text-zinc-400">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/40 p-5 font-mono text-xs leading-6 text-zinc-300">
            <div className="mb-1 font-sans text-sm font-bold text-amber-100">Commands</div>
            <div>node scripts/sync-registry.mjs <span className="text-zinc-500"># data/ → engine registry</span></div>
            <div>node scripts/synth-audio.mjs <span className="text-zinc-500"># original SFX + score</span></div>
            <div>npx tsx --test engine/tests/registry.test.ts</div>
            <div>npx remotion studio production/remotion/index.ts</div>
            <div>npx remotion render production/remotion/index.ts Showcase out/showcase.mp4</div>
          </div>
          <p className="text-xs text-zinc-500">Showcase uses a provisional viewer design and generic stand-ins. Wheel portraits are silhouettes because no character has an approved, published appearance yet. Narration is subtitle-only (draft timing): no voice audio exists.</p>
        </section>
      </main>
    </div>
  );
}
