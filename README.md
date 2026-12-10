# Fate Roulette — Foundation (data + skills only)
Bộ sườn GitHub cho series TikTok. Không chứa code vòng quay, engine, UI, hình minh họa, video hay dependency. Tên và định dạng video hiện chỉ là đề xuất có thể sửa. 9 hồ sơ nhân vật ban đầu kế thừa từ starter cũ, đều là concept chưa xác nhận xuất hiện; lịch sử phát hành trống.
## Bắt đầu
Upload nội dung thư mục lên repo GitHub. Cho AI đường dẫn repo và yêu cầu đọc AGENTS.md cùng skill chính. PROMPT.md là prompt dùng lại. Khi có AI thiết kế vòng quay, chỉ dẫn nó đọc contracts/wheel.md; code do AI đó tạo. Sau khi có nhân vật thật, lưu asset và cập nhật hồ sơ; sau khi xác nhận phát hành phần video, ghi vào episode record để vòng quay tương lai biết nhân vật đã xuất hiện.
## Thư mục
- `skills/`: 9 skill nội bộ theo định dạng SKILL.md, đọc theo nhiệm vụ; không phải công cụ tự chạy.
- `data/`: hồ sơ nhân vật, tập phim, snapshot, cấu hình.
- `contracts/`: giao ước dữ liệu cho engine tương lai, không quy định thẩm mỹ.
- `assets/`: kho trống chờ asset thật.
- `templates/`: mẫu JSON cho việc cập nhật.
- `engine/`, `production/`: chỗ dành cho code và sản xuất sau này.
- `references/external-tools.md`: link skill Remotion chính thức và tài liệu media, chưa cài đặt.
Không cần npm install, build hoặc render ở giai đoạn này. Chỉ kiểm tra tính hợp lệ JSON và đường dẫn khi thêm dữ liệu. Nếu AI chỉ đọc GitHub, yêu cầu nó trả patch để chủ repo tự cập nhật. Không đưa API key vào GitHub.
