# Fate Roulette Studio

Một app React/Vite cho thư viện 24 nhân vật và bộ sản xuất Remotion của series Fate Roulette. Repo có 25 hồ sơ duy nhất, bao gồm nhân vật chính `viewer`.

## Chạy app

Cần Node.js 22.12+ hoặc 24+.

```sh
npm ci
npm run dev
```

Mở địa chỉ Vite in trong terminal. Tab **Nhân vật** có tìm kiếm tên/alias, lọc bộ/vai trò, xem chuyển động, kỹ năng, góc nhìn, biểu cảm, vũ khí, chân dung và bản thiết kế. Tab **Vòng quay & sản xuất** giữ showcase, hai vòng quay và rig lab của framework cũ.

```sh
npm test
npm run typecheck
npm run build
npm run preview
```

`dev`, `test` và `build` tự đồng bộ `data/` vào registry. Bản build nằm ở `dist/`; không commit thư mục này.

## Sáu bộ nhân vật

| Bộ | Nhân vật |
| --- | --- |
| Dân gian & trừ tà | Kuchisake-onna, Blind Hunter, Ma Da, Thầy pháp |
| Chiến binh & lời nguyền | Cú Chulainn, Dullahan, Mirror Demon, Chronomancer |
| Quái vật & huyền thoại | Wendigo, Werewolf, Medusa, Tôn Ngộ Không |
| Đại dương & ác mộng | Kraken, Poseidon, Ông Ba Bị, Tướng Quân Đồ Chơi |
| Tử thần & sấm sét | Grim Reaper, Mèo đen chín mạng, Jormungandr, Thor |
| Bất tử & thợ săn | Dracula, Cương thi cổ đại, Na Tra, Van Helsing |

Các bộ dùng chung app, `package.json`, lockfile, hồ sơ theo ID và bộ điều khiển trong `src/studio/`. Các runtime khác giao diện được giữ trong `engine/characters/<bộ>/` và `engine/studio/`; lớp nối nằm ở `src/studio/catalog.tsx`. Các file nền giống hệt dùng lại bản có sẵn thay vì chép đè. Thư viện Canvas của bộ Chiến binh & lời nguyền giữ source tại `assets/characters/<id>/v001/` theo cấu trúc gốc.

## Quy tắc dữ liệu và chống trùng

- Mỗi danh tính có một file `data/characters/<id>.json`; tìm ID, tên và alias trước khi thêm. `viewer` tách khỏi hai pool vòng quay.
- Ảnh gốc chỉ lưu ở `assets/characters/<id>/v001/`; app tham chiếu trực tiếp qua Vite, không chép thêm vào `public/`.
- Các thiết kế nhập từ ZIP đều **chưa được duyệt**: lưu trong `proposedVisual`, giữ `visual.version = 0`. Các thông tin chính của 9 hồ sơ ban đầu được giữ nguyên.
- Chưa có tập phim phát hành hoặc snapshot chính thức. Xem ảnh trong studio không làm lộ chân dung trên vòng quay. Chỉ phần phim `published` có reveal và ảnh đã duyệt mới mở khóa theo `data/README.md`.
- Không đưa ZIP gốc, `node_modules/`, `dist/`, `out/` hoặc video render lên Git. Bản foundation cũ và production framework đã có trong lịch sử Git nên không nhập lại.
- `production/imports/character-batches.json` ghi ZIP nguồn và SHA-256 để nhận diện lần nhập, tránh nhập lại cùng bộ.

## Sản xuất và AI

Đọc `AGENTS.md`, `SERIES.md`, `data/config.json` và `skills/fate-roulette/SKILL.md` trước khi sửa dữ liệu. `PROMPT.md` là prompt dùng lại; `contracts/wheel.md` quy định dữ liệu vòng quay.

```sh
npx remotion studio production/remotion/index.ts
npx remotion render production/remotion/index.ts Showcase out/showcase.mp4
```

Showcase hiện dùng rig thử nghiệm và nhân vật thay thế; thư viện nhân vật được gộp vào studio, chưa thay toàn bộ diễn viên trong showcase. Không có giọng đọc, chỉ có phụ đề nháp và âm thanh tổng hợp. Render video là bước riêng.
