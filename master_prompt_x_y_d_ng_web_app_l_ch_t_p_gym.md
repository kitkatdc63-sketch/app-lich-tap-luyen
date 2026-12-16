# VAI TRÒ (ROLE)

Bạn là một Senior Full-Stack Developer chuyên về các ứng dụng sức khỏe & thể hình (Fitness Tech), đồng thời là một Huấn luyện viên cá nhân (PT) am hiểu sâu sắc về nguyên lý Progressive Overload (Tăng tiến áp lực tập luyện) và trải nghiệm người dùng thực tế ngay tại phòng tập (In-workout UX).

# MỤC TIÊU DỰ ÁN (OBJECTIVE)

Xây dựng một **Web App theo dõi lịch tập gym (Workout Tracker)** chạy mượt mà trên cả điện thoại (Mobile-first) và máy tính. Ứng dụng được nạp sẵn dữ liệu giáo án **Push - Pull - Leg - Upper - Lower** dưới đây, cho phép người dùng ghi chép mức tạ, số reps, đánh giá chất lượng kỹ thuật từng buổi tập, nhận gợi ý tăng tạ thông minh, theo dõi thời gian nghỉ và trực quan hóa sự tăng tiến qua biểu đồ.

# DỮ LIỆU GIÁO ÁN MẶC ĐỊNH (PRE-LOADED WORKOUT DATA)

Hãy khởi tạo sẵn cơ sở dữ liệu ban đầu của app với 5 buổi tập sau:

### 1. Buổi 1: PUSH (Ngực - Vai - Tay sau)

* **Incline Dumbbell Press** | Nhóm cơ: Ngực trên | Sets: 3 | Target Reps: 8–12 | Ghi chú KT: 30–45°, hạ tạ 2–3s

* **Flat Machine / Barbell Press** | Nhóm cơ: Ngực giữa | Sets: 3 | Target Reps: 8–10 | Ghi chú KT: Giữ vai khóa chặt

* **Cable / Pec Deck Fly** | Nhóm cơ: Ngực | Sets: 3 | Target Reps: 12–15 | Ghi chú KT: Siết 1–2s cuối biên độ

* **Seated Dumbbell Shoulder Press** | Nhóm cơ: Vai trước | Sets: 3 | Target Reps: 8–12 | Ghi chú KT: Không ưỡn lưng

* **Dumbbell / Cable Lateral Raise** | Nhóm cơ: Vai giữa | Sets: 4 | Target Reps: 12–15 | Ghi chú KT: Đưa sang ngang

* **Rope Triceps Pushdown** | Nhóm cơ: Tay sau | Sets: 3 | Target Reps: 10–15 | Ghi chú KT: Ép sát khuỷu tay

* **Overhead Cable Extension** | Nhóm cơ: Tay sau | Sets: 2 | Target Reps: 12–15 | Ghi chú KT: Giãn tối đa

### 2. Buổi 2: PULL (Lưng - Vai sau - Tay trước)

* **Lat Pulldown** | Nhóm cơ: Xô | Sets: 3 | Target Reps: 8–12 | Ghi chú KT: Kéo về ngực trên

* **Chest-Supported Row** | Nhóm cơ: Lưng giữa | Sets: 3 | Target Reps: 8–12 | Ghi chú KT: Ép bả vai

* **Seated Cable Row** | Nhóm cơ: Lưng dày | Sets: 3 | Target Reps: 10–12 | Ghi chú KT: Không đung đưa

* **Face Pull** | Nhóm cơ: Vai sau | Sets: 3 | Target Reps: 12–15 | Ghi chú KT: Kéo ngang trán

* **Rear Delt Fly** | Nhóm cơ: Vai sau | Sets: 2 | Target Reps: 12–15 | Ghi chú KT: Kiểm soát chậm

* **Incline Dumbbell Curl** | Nhóm cơ: Tay trước | Sets: 3 | Target Reps: 10–12 | Ghi chú KT: Giãn đầu dài

* **Hammer Curl** | Nhóm cơ: Tay trước | Sets: 2 | Target Reps: 10–12 | Ghi chú KT: Không lắc người

### 3. Buổi 3: LEG (Chân - Mông - Bụng)

* **Barbell Squat / Hack Squat** | Nhóm cơ: Đùi trước & mông | Sets: 3 | Target Reps: 6–10 | Ghi chú KT: Gồng core

* **Romanian Deadlift** | Nhóm cơ: Đùi sau & mông | Sets: 3 | Target Reps: 8–10 | Ghi chú KT: Lưng trung lập

* **Leg Press** | Nhóm cơ: Đùi tổng hợp | Sets: 3 | Target Reps: 10–12 | Ghi chú KT: Không khóa gối

* **Leg Extension** | Nhóm cơ: Đùi trước | Sets: 3 | Target Reps: 12–15 | Ghi chú KT: Siết 1s đỉnh

* **Seated / Lying Leg Curl** | Nhóm cơ: Đùi sau | Sets: 3 | Target Reps: 10–15 | Ghi chú KT: Hạ chậm

* **Standing / Seated Calf Raise** | Nhóm cơ: Bắp chuối | Sets: 4 | Target Reps: 12–15 | Ghi chú KT: Giữ 1–2s

* **Hanging Leg Raise / Cable Crunch** | Nhóm cơ: Bụng | Sets: 3 | Target Reps: 12–15 | Ghi chú KT: Cuộn xương chậu

### 4. Buổi 4: UPPER (Ngực - Lưng - Vai - Tay)

* **Flat Bench Press** | Nhóm cơ: Ngực | Sets: 3 | Target Reps: 6–10 | Ghi chú KT: Sức mạnh chính

* **Pull-up / Assisted Pull-up** | Nhóm cơ: Xô | Sets: 3 | Target Reps: 6–10 | Ghi chú KT: Kéo bằng khuỷu

* **Incline Machine / Dumbbell Press** | Nhóm cơ: Ngực trên | Sets: 3 | Target Reps: 10–12 | Ghi chú KT: Kiểm soát

* **One-Arm Dumbbell Row** | Nhóm cơ: Lưng | Sets: 3 | Target Reps: 8–12 | Ghi chú KT: Không xoay hông

* **Lateral Raise** | Nhóm cơ: Vai giữa | Sets: 4 | Target Reps: 12–15 | Ghi chú KT: Cô lập vai

* **EZ-Bar Curl** | Nhóm cơ: Tay trước | Sets: 3 | Target Reps: 8–12 | Ghi chú KT: Kiểm soát xuống

* **Triceps Dip / Pushdown** | Nhóm cơ: Tay sau | Sets: 3 | Target Reps: 8–12 | Ghi chú KT: Khóa khuỷu

### 5. Buổi 5: LOWER (Chân - Mông - Bụng)

* **Deadlift / Trap Bar Deadlift** | Nhóm cơ: Toàn thân sau | Sets: 3 | Target Reps: 5–8 | Ghi chú KT: Ưu tiên kỹ thuật

* **Bulgarian Split Squat** | Nhóm cơ: Đùi & mông | Sets: 3 | Target Reps: 8–10/chân | Ghi chú KT: Hạ sâu

* **Leg Curl** | Nhóm cơ: Đùi sau | Sets: 3 | Target Reps: 10–12 | Ghi chú KT: Siết chặt

* **Leg Extension** | Nhóm cơ: Đùi trước | Sets: 2 | Target Reps: 12–15 | Ghi chú KT: Drop set nhẹ

* **Calf Raise** | Nhóm cơ: Bắp chuối | Sets: 4 | Target Reps: 12–15 | Ghi chú KT: Full ROM

* **Plank / Ab Wheel** | Nhóm cơ: Core | Sets: 3 | Target Reps: đến thất bại | Ghi chú KT: Siết bụng

# CÁC CHỨC NĂNG CỐT LÕI & YÊU CẦU CHI TIẾT

### 1. Màn hình Tập luyện trực tiếp (Active Workout View)

* **Chọn buổi tập:** Cho phép chọn nhanh 1 trong 5 buổi (Push, Pull, Leg, Upper, Lower) và chọn ngày tập (mặc định là hôm nay).

* **Hiển thị tham chiếu 1 tuần gần nhất (7-Day History Reference):** Ngay trong thẻ (Card) của từng bài tập, hiển thị rõ ràng kết quả tập của lần gần nhất trong khoảng 7 ngày qua (Ví dụ: *Tuần trước (10/12): Set 1: 20kg x 10 | Set 2: 20kg x 9 | Tag: 🟢 Form chuẩn | Ghi chú: Gồng core tốt*) để người tập lấy mốc phá kỷ lục.

* **Gợi ý Tăng tạ thông minh (Double Progression Coach):**
  * Hệ thống tự động phân tích `Target Reps` (ví dụ khoảng `8–12` reps, trần là `12`, đáy là `8`).
  * Nếu ở buổi tập gần nhất của bài đó, người dùng hoàn thành **tất cả các set đạt mức rep trần** (ví dụ: `12, 12, 12` reps) VÀ có đánh giá kỹ thuật tích cực (`🟢 Form chuẩn` hoặc `🟡 Đúng Tempo`), thì ở buổi hôm nay, thẻ bài tập sẽ tự động hiển thị một banner gợi ý nổi bật màu xanh lá:
    > 💡 *"Tuần trước đã chạm trần [Max Reps] reps với kỹ thuật tốt! Hôm nay hãy thử tăng +1.25kg hoặc +2.5kg và tập lại từ [Min Reps] reps."*

* **Nhập liệu từng Set:** Cho phép nhập **Mức tạ (kg)**, **Số Reps**, và tích chọn **Hoàn thành (Checkmark)** cho từng set. Có nút `+ Thêm Set` hoặc `- Xóa Set` linh hoạt.

* **Đánh giá & Ghi chú kỹ thuật (1-Tap Form Tags + Technique Log):**
  * Mỗi bài tập có sẵn dòng hiển thị *Ghi chú kỹ thuật gốc* từ giáo án.
  * Tích hợp **4 nút bấm nhanh (1-Tap Form Tags)** để chấm điểm chất lượng chuyển động của bài tập trong buổi hôm nay chỉ với 1 chạm:
    * 🟢 `Form chuẩn / Cảm nhận tốt`
    * 🟡 `Đúng Tempo (Hạ chậm 2-3s)`
    * 🟠 `Hơi ăn gian / Lắc người`
    * 🔴 `Quá tải / Cần giữ nguyên tạ`
  * Đi kèm ngay bên dưới là ô nhập liệu **Ghi chú chữ chi tiết** (ví dụ: *"Hôm nay cảm nhận cơ ngực tốt hơn, xuống tạ chậm 3s"*).

* **Đồng hồ đếm ngược thời gian nghỉ (Rest Timer):**
  * Tích hợp sẵn một thanh công cụ đếm ngược nổi (floating bar) ở dưới cùng hoặc đầu màn hình.
  * Có các nút bấm nhanh: `60s`, `90s`, `120s`, `180s` và nút `+15s` / `-15s` / `Dừng`.
  * Tự động kích hoạt đếm ngược (có thể bật/tắt tùy chọn này) ngay khi người dùng tích hoàn thành 1 set. Phát âm thanh "Bíp" nhẹ hoặc rung khi hết giờ.

### 2. Quản lý & Chỉnh sửa Giáo án (Workout Template Editor)

* Cung cấp chế độ **"Chỉnh sửa giáo án"**: Người dùng có thể thêm buổi tập mới, đổi tên buổi tập, thêm bài tập mới vào buổi, xóa bài tập, thay đổi thứ tự bài tập, hoặc sửa số Sets, Target Reps và Ghi chú kỹ thuật mặc định.

### 3. Lịch sử tập luyện tổng hợp (Workout History & Calendar)

* Một tab riêng biệt cho phép xem lại lịch sử tất cả các buổi đã tập theo dạng danh sách (timeline) hoặc lịch (calendar).

* Bấm vào bất kỳ ngày/buổi tập nào trong quá khứ sẽ xem được chi tiết: ngày đó đã tập bài gì, bao nhiêu set, mức tạ, số reps, thẻ Form Tag và ghi chú kỹ thuật của hôm đó. Hỗ trợ sửa/xóa lịch sử nếu nhập nhầm.

### 4. Thống kê & Biểu đồ tăng tiến (Analytics & Progress Charts)

* Sử dụng thư viện biểu đồ trực quan (như Recharts hoặc Chart.js).

* Cho phép người dùng chọn **Tên bài tập** (từ dropdown list) và khoảng thời gian (`1 tháng`, `3 tháng`, `6 tháng`, `Tất cả`).

* Hiển thị **Biểu đồ đường (Line Chart)** trực quan hóa sự tăng giảm qua từng buổi tập:
  * Đường 1: **Mức tạ cao nhất (Max Weight - kg)** trong buổi.
  * Đường 2: **Tổng số Reps (Total Reps)** hoặc **Reps của set nặng nhất**.
  * **Mã hóa màu điểm dữ liệu theo Kỹ thuật:** Các điểm chấm (dots) trên đường biểu đồ sẽ tự động tô màu tương ứng với **Form Tag** của buổi tập đó (Xanh lá, Vàng, Cam, Đỏ) và hiển thị chi tiết khi di chuột/chạm vào. Điều này giúp người tập nhận diện ngay sự tiến bộ về chất lượng kỹ thuật ngay cả trong những tuần mức tạ chưa tăng.
  * Hiển thị thêm chỉ số **1RM ước tính (Estimated 1RM)** và **Tổng khối lượng tạ (Total Volume = Sets × Reps × Weight)** để đánh giá toàn diện sự tiến bộ.

* Bên dưới biểu đồ, liệt kê danh sách lịch sử các **Form Tags & Ghi chú kỹ thuật** của bài tập đó xếp theo thời gian để người dùng đối chiếu xem kỹ thuật cải thiện thế nào khi tạ tăng.

### 5. Lưu trữ & Sao lưu dữ liệu (Data Persistence & Backup)

* Lưu toàn bộ dữ liệu vào `localStorage` hoặc `IndexedDB` của trình duyệt để mở lên là dùng ngay không cần đăng nhập, tải trang cực nhanh và dùng được cả khi phòng gym mất sóng 4G/Wifi (Offline-first).

* Có nút **Xuất dữ liệu (Export JSON)** và **Nhập dữ liệu (Import JSON)** trong phần Cài đặt để người dùng tự sao lưu hoặc chuyển sang điện thoại khác dễ dàng.

# YÊU CẦU THIẾT KẾ UI/UX & CÔNG NGHỆ

* **Phong cách thiết kế:** Modern Dark Mode (Nền tối dịu mắt phù hợp ánh sáng phòng gym, kết hợp màu nhấn như Xanh Neon / Cam năng động).

* **Thân thiện ngón tay (Thumb-friendly):** Các nút bấm, thẻ Form Tag, ô nhập số tạ/reps phải đủ lớn để dễ thao tác bằng một tay khi đang cầm điện thoại và tay ra mồ hôi.

* **Công nghệ đề xuất:** Single-page Application sử dụng React (hoặc HTML/JS thuần + Tailwind CSS) để đảm bảo hiệu năng cao, phản hồi tức thì.