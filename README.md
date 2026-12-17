# Noel Wish Wall — Tường lời chúc Giáng Sinh

Ứng dụng web cho sự kiện Giáng Sinh (giao diện tiếng Nhật). Khách quét mã QR trên màn hình lớn, chọn một sticker, vẽ thêm nếu muốn, viết lời chúc rồi gửi. Lời chúc xuất hiện ngay giữa màn hình lớn, giữa những sticker đang trôi và va chạm nhau.

Bản đang chạy: https://merry-christmas.vudungit92.workers.dev

## Mục lục

- [Cách hoạt động](#cách-hoạt-động)
- [Tính năng](#tính-năng)
- [Công nghệ](#công-nghệ)
- [Chạy trên máy](#chạy-trên-máy)
- [Cấu hình Firebase](#cấu-hình-firebase)
- [Triển khai lên Cloudflare](#triển-khai-lên-cloudflare)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Lệnh hữu ích](#lệnh-hữu-ích)
- [Lưu ý và giới hạn](#lưu-ý-và-giới-hạn)

## Cách hoạt động

| Địa chỉ | Dành cho | Nội dung |
| --- | --- | --- |
| `/` | Màn hình lớn của ban tổ chức | Màn hình chính: sticker trôi, lời chúc, mã QR, nhạc |
| `/?mode=submit` | Khách (đây là link trong mã QR) | Chỉ có form gửi lời chúc |
| `/?mode=admin` | Ban tổ chức | Quản lý lời chúc, biểu tượng, cài đặt, nhạc |

Không có đăng nhập và không có bước duyệt: lời chúc gửi lên là hiện ngay. Dữ liệu nằm trong Firestore và cập nhật theo thời gian thực.

## Tính năng

### Màn hình chính (`/`)

- Nền xanh có dây đèn, rừng thông và tuyết rơi, co giãn theo mọi kích thước màn hình.
- Các sticker chuyển động theo vật lý: nảy khỏi khung hình, nảy khỏi mã QR và nảy vào nhau.
- Mã QR nằm giữa phía dưới.
- **Lời chúc mới gửi** hiện ngay: sticker và lời chúc phóng to nổi lên giữa màn hình trong 5 giây, các icon ở đó dạt sang hai bên, kèm pháo hoa, tuyết tung hoặc cả hai (chọn ngẫu nhiên). Sau đó sticker hạ xuống đúng chỗ đó và tiếp tục trôi. Nhiều lời chúc gửi cùng lúc sẽ xếp hàng.
- **Luân phiên ngẫu nhiên:** mỗi lời chúc hiện 5 giây, giữa hai lời cách nhau 10 giây, không lặp liền kề, lời được ghim có xác suất gấp đôi. Bấm vào một sticker để xem lời chúc của nó. Chỉnh nhịp bằng `FEATURE_MS` và `IDLE_MS` trong [PublicStage.tsx](src/components/PublicStage.tsx).
- **Hình mẫu nhường chỗ lời chúc thật:** có 21 sticker mẫu. Mỗi lời chúc thật hạ xuống thì một sticker mẫu mờ dần rồi biến mất, theo thứ tự trộn cố định (mọi màn hình giống nhau). Từ 21 lời chúc trở lên chỉ còn hình của người dùng thật.
- Hiển thị tối đa **500** lời chúc cùng lúc (`MAX_WISHES`), icon tự nhỏ lại khi nhiều hình. Va chạm dùng lưới không gian nên vẫn mượt.
- Điều khiển bằng cụm nút mờ ở góc (di chuột vào để thấy rõ) hoặc phím tắt:

  | Thao tác | Phím tắt |
  | --- | --- |
  | Phóng to / thu nhỏ icon (50%–200%, mặc định 200%) | `+` / `-` |
  | Nhanh hơn / chậm lại (20%–400%, mặc định 20%) | `]` / `[` |
  | Bật tắt nhạc, toàn màn hình, sang trang gửi, sang trang quản trị | các nút ở góc |

  Kích thước và tốc độ được lưu theo từng trình duyệt (localStorage).

### Trang gửi lời chúc (`/?mode=submit`)

- Dạng slide: mỗi lúc chỉ hiện một sticker lớn, vuốt trái/phải (hoặc bấm mũi tên) để chọn trong 21 hình có sẵn và các biểu tượng tùy chỉnh.
- **Brush (ブラシ):** vẽ trực tiếp lên sticker, có 8 màu và bảng chọn màu tự do, 3 độ dày, hoàn tác và xóa hết. Không vẽ cũng được. Khi bật Brush thì không vuốt được (để khỏi nhầm với nét vẽ), hãy dùng mũi tên hoặc tắt Brush.
- **Tự chụp ảnh (自撮りで作る):** đồng ý điều khoản riêng tư, mở camera với khung oval để ướm mặt, bấm chụp (ảnh chỉ lấy phần trong khung oval, nền trong suốt). Sau đó vuốt chọn 1 trong **24 lựa chọn** (không bắt buộc: mặc định là **衣装なし**, chỉ có khuôn mặt): 10 trang phục SVG vẽ tay dạng cute có viền (ông già Noel, tuần lộc, người tuyết, elf, bà Noel, bánh gừng, thiên thần, cây thông, chim cánh cụt, hộp quà) + 13 trang phục ghép từ sticker mẫu (ông già Noel, tuần lộc, người tuyết, chim cánh cụt, ngôi sao, bánh gừng, mũ Noel, mũ len, hộp quà, cốc cacao…) rồi nhập tên, lời chúc và gửi. Ảnh mặt ghép trang phục hiện trên màn hình chính như một sticker. Camera cần HTTPS (localhost cũng được); không có camera thì chọn ảnh từ máy. Trang phục là SVG trong [costumes.ts](src/lib/costumes.ts).
- Khi gửi, sticker và nét vẽ được ghép thành một ảnh **nền trong suốt** (lưu ở trường `imageData`). Màn hình chính hiển thị đúng ảnh đó. Không vẽ thì dùng sticker gốc.
- Trang này chỉ có form: không có liên kết sang màn hình chính hay trang quản trị, và không tải danh sách lời chúc. Sau khi gửi có nút quay lại màn hình nhập.

### Trang quản trị (`/?mode=admin`)

- Xem, ghim, xóa lời chúc; đăng nhanh lời chúc của ban tổ chức.
- Quản lý biểu tượng tùy chỉnh (SVG hoặc ảnh), bật tắt từng sticker mẫu.
- Tùy chỉnh màn hình: tiêu đề, chủ đề màu, tuyết, hiển thị QR.
- In áp phích QR.
- **Nhạc nền tự import:** bấm 曲を追加 để chọn một hoặc nhiều file nhạc (mp3, m4a, wav, ogg, flac; tối đa 60 MB mỗi file). Màn hình chính tự phát lần lượt theo thứ tự trong danh sách (đổi thứ tự bằng mũi tên, xóa bằng thùng rác), hết bài cuối thì quay lại bài đầu và lặp mãi. Chưa có bài nào thì dùng nhạc tổng hợp có sẵn.

## Công nghệ

React 19, TypeScript, Vite 8, Tailwind CSS 4, Firebase Firestore (không dùng Authentication), `motion`, `qrcode.react`, `lucide-react`. Triển khai bằng Cloudflare Workers (Static Assets).

## Chạy trên máy

Cần Node.js 20 trở lên.

```bash
npm install --legacy-peer-deps
npm run dev
```

`npm install` thường lỗi xung đột peer dependency giữa Vite 8 và esbuild, nên cần cờ `--legacy-peer-deps`. Mở `http://localhost:3000` (nếu cổng bận, Vite tự chọn cổng khác).

### Mã QR khi chạy trên máy

Mã QR chứa địa chỉ trang gửi lời chúc. Điện thoại không mở được `localhost`, nên cần địa chỉ mạng LAN. Tạo file `.env.local`:

```env
VITE_PUBLIC_URL="http://192.168.x.x:3000"
```

Thay bằng IP máy tính và đúng cổng đang chạy. Điện thoại phải cùng Wi-Fi và tường lửa phải mở cổng đó. Nếu để trống, QR dùng địa chỉ đang mở trang. File `.env.local` không được đưa lên git.

## Cấu hình Firebase

Dự án dùng Firestore, cấu hình trong [firebase-applet-config.json](firebase-applet-config.json) (gồm project ID, database ID và khóa web của Firebase; khóa web không phải bí mật, an toàn dựa vào rules). Muốn dùng project của bạn, thay các giá trị trong file đó.

Quy tắc bảo mật nằm ở [firestore.rules](firestore.rules). Mỗi lần sửa file này cần dán lại vào Firebase Console, mục Firestore Database, Rules, rồi bấm **Publish**. Chú ý chọn đúng database trong `firestoreDatabaseId` của file cấu hình, không phải database `(default)`.

- Chưa Publish thì gửi lời chúc báo `Missing or insufficient permissions`.
- Tính năng vẽ Brush và tự chụp ảnh cần rules mới nhất (có trường `imageData`). Nếu chưa Publish, trang gửi tự gửi lại lời chúc bằng sticker gốc, nét vẽ sẽ mất.
- Rules hiện cho phép mọi người đọc và ghi lời chúc, biểu tượng, cài đặt, chỉ kiểm tra dữ liệu đúng dạng (xem [Lưu ý](#lưu-ý-và-giới-hạn)).

Các collection:

- `wishes`: lời chúc (tên, nội dung, sticker, ảnh vẽ `imageData` nếu có, ghim).
- `icons`: biểu tượng tùy chỉnh do admin thêm.
- `settings/main`: tiêu đề sự kiện, tốc độ, tuyết, nhạc, hiển thị QR.

## Triển khai lên Cloudflare

Đăng nhập Wrangler một lần: `npx wrangler login`. Sau đó:

```bash
npm run deploy
```

Lệnh này chạy [scripts/deploy.mjs](scripts/deploy.mjs): build Vite rồi `wrangler deploy` theo [wrangler.jsonc](wrangler.jsonc). Script đặt `VITE_PUBLIC_URL` về rỗng khi build, để mã QR dùng địa chỉ thật của trang thay vì IP mạng LAN trong `.env.local`.

Muốn dùng tên miền riêng, thêm Custom Domain cho Worker `merry-christmas` trong Cloudflare Dashboard.

## Cấu trúc thư mục

```
public/stickers/   21 sticker (webp, nền trong suốt)
public/stage/      dây đèn, rừng thông, bông tuyết
img/               ảnh thiết kế gốc dùng để tách sticker và nền
src/components/    PublicStage (màn hình chính), MobileSubmitView (trang gửi),
                   AdminDashboard, CelebrationCanvas (pháo hoa, tuyết),
                   MusicLibraryPanel, StageBackdrop
src/hooks/         useEventData: đọc và ghi Firestore
src/lib/           sticker, Firebase, nhạc (musicLibrary, playlistPlayer), địa chỉ QR
scripts/           deploy.mjs
firestore.rules    quy tắc bảo mật Firestore
wrangler.jsonc     cấu hình Cloudflare Workers
```

## Lệnh hữu ích

| Lệnh | Việc làm |
| --- | --- |
| `npm run dev` | chạy máy phát triển |
| `npm run build` | build ra thư mục `dist` |
| `npm run lint` | kiểm tra kiểu TypeScript |
| `npm run deploy` | build và đưa lên Cloudflare |

## Lưu ý và giới hạn

- **Không có đăng nhập.** Ai biết đường dẫn `/?mode=admin` đều xóa được lời chúc hoặc đổi cài đặt. Việc "khóa" màn hình chính với khách quét QR chỉ ở mức giao diện: link QR chỉ mở form gửi, nhưng ai tự gõ địa chỉ gốc `/` vẫn vào được. Nếu cần chặn thật, hãy đặt mật khẩu cho trang quản trị hoặc giới hạn quyền ghi trong rules.
- **Nhạc lưu trong trình duyệt** (IndexedDB), không đồng bộ giữa các máy: phải import ở chính trình duyệt chạy màn hình chính. Trình duyệt chặn tự phát âm thanh khi vừa mở trang, nên lần đầu cần chạm hoặc bấm phím bất kỳ; đi từ trang quản trị sang màn hình chính bằng nút thì nhạc phát luôn.
- Màn hình chính chỉ dựng 500 lời chúc mới nhất (cùng sticker mẫu còn lại). Lời cũ hơn vẫn xem được ở trang quản trị.
- Các màn hình cùng kích thước và cùng danh sách lời chúc thấy cảnh sticker giống nhau, vì mô phỏng vật lý tính từ giờ hệ thống. Khi có lời chúc mới, đổi kích thước icon hoặc tốc độ, cảnh được dựng lại.
- Dữ liệu cũ trong Firestore giữ nguyên ngôn ngữ lúc được gửi.
- [firestore.rules.test.ts](firestore.rules.test.ts) còn viết theo quy tắc cũ (có quản trị viên), chưa cập nhật.


## Hiệu ứng vui & tương tác (bổ sung)

- Màn hình chính: tuyết dày dần theo số lời chúc; pháo hoa ở các mốc 10/25/50/100/150/200/300/400/500 lời chúc; chạm vào icon thì nảy + xoay + tiếng "ting"; thanh đếm ngược đến Giáng sinh (đúng 0 giờ ngày 25/12 có pháo hoa, tuyết, chữ "メリークリスマス!" và nhạc Jingle Bells; thử bằng `?countdown=20`); tiếng chuông riêng khi có lời chúc mới.
- Người gửi chọn **kiểu xuất hiện** (ズーム / 空から / 花火) và **khung viền lời chúc** (なし / キャンディ / 雪 / 星). Sau khi gửi có confetti và nút **思い出の画像を保存** (xuất ảnh 1080×1350 hoặc mở chia sẻ).
- Người xem bấm ❤ ở khung lời chúc đang hiển thị; lời chúc được nhiều tim sẽ to hơn (tối đa +40%).
- Các trường mới của wish (`entrance`, `frame`, `hearts`) cần `firestore.rules` mới (đã cập nhật trong repo) — hãy publish lên Firebase Console. Chưa publish thì lời chúc vẫn gửi được nhưng mất kiểu/khung, và ❤ không được lưu.
