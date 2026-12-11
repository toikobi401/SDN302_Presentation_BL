# Kịch bản Part 5: ví dụ minh hoạ React → Express → MongoDB

Part 5 **không còn demo live**. Phần này trình bày bằng slide ví dụ: mỗi ví dụ là một sơ đồ luồng gồm 6 box (step) nối bằng mũi tên, lấy từ code thật của repo.
Phần demo live cũ được giữ ở **Phụ lục** cuối file, dùng làm phương án dự phòng hoặc tài liệu tự học.

| Slide (Canva) | Nội dung | Thời gian |
|---|---|---|
| 29 | Mở đầu Part 5: PRACTICAL · EXAMPLE + SUMMARY | 0:20 |
| 30 | EXAMPLE DATABASE: hai collection `classes` và `students` | 1:00 |
| 31 | EXAMPLE 1 · CORS: vì sao trình duyệt kiểm tra (sơ đồ 6 bước) | 1:15 |
| 32 | EXAMPLE 2 · GET: React → Express → MongoDB (sơ đồ 6 bước) | 1:30 |
| 33 | EXAMPLE 3 · POST + ERROR HANDLING (sơ đồ 6 bước) | 1:30 |
| 34 | WRAP-UP: ba điều cần nhớ | 0:40 |

---

## Sơ đồ trên slide 31, 32 và 33

Cách đọc chung: **hàng trên là request** (trái → phải), mũi tên đi xuống, **hàng dưới là response** (phải → trái) quay về React.
Màu box: tím = React (client), cam = Express (server), trắng = MongoDB/Mongoose (slide 31: trắng = trình duyệt).

### Slide 31 · CORS

| Bước | Box | Code tương ứng |
|---|---|---|
| 1 | REACT: trang chạy ở `localhost:3000`, axios gọi `localhost:5000/api/students` (khác port = khác origin) | `client/src/api/studentApi.js:8` |
| 2 | BROWSER: gửi request kèm header `Origin: http://localhost:3000` | (trình duyệt tự thêm) |
| 3 | EXPRESS: `cors({ origin: CLIENT_URL })` thêm header `Access-Control-Allow-Origin` | `server/app.js:17`, `server/.env.example:5` |
| 4 | RESPONSE: 200 OK + `Access-Control-Allow-Origin: http://localhost:3000` | |
| 5 | BROWSER: origin khớp → JS được đọc response; thiếu header → chặn, axios báo "Network Error" (Postman vẫn chạy) | |
| 6 | REACT: axios resolve → data vào state, danh sách render | `StudentPanel.jsx:23` |

### Slide 32 · GET

| Bước | Box | Code tương ứng |
|---|---|---|
| 1 | REACT: chọn lớp SE1801, gõ "an"; StudentPanel tạo `params`, bỏ field rỗng | `client/src/components/StudentPanel.jsx:22–26` |
| 2 | AXIOS: `getStudents(params)` → `GET /api/students?classId=…&search=an` | `client/src/api/studentApi.js:8` |
| 3 | EXPRESS: đọc `req.query`, `String()` + `escapeRegex` → `filter` | `server/app.js:205–212` |
| 4 | MONGODB: `Student.find(filter).populate("classId")` → documents (BSON) | `server/app.js:214–216` |
| 5 | RESPONSE: `res.json` → 200; Date → chuỗi ISO, Decimal128 → `$numberDecimal` | `server/app.js:218` |
| 6 | REACT: `setStudents(data)` → bảng render lại với `formatDate`, `formatMoney` | `StudentPanel.jsx` + `client/src/utils/format.js` |

### Slide 33 · POST + lỗi

| Bước | Box | Code tương ứng |
|---|---|---|
| 1 | REACT FORM: `submit()` gom ô phẳng thành `address`, `""` → `null` | `client/src/components/StudentPanel.jsx:45–49` |
| 2 | AXIOS: `createStudent(body)` → `POST /api/students` | `client/src/api/studentApi.js:9` |
| 3 | EXPRESS: đọc `req.body`, kiểm tra lớp tồn tại → `Student.create(body)` | `server/app.js:224–228` |
| 4 | MONGOOSE: validator chạy; email `abc` → `ValidationError` (hợp lệ → 201) | `server/models/Student.js:26` |
| 5 | HANDLE ERROR: ValidationError → 400, trùng key 11000 → 409, còn lại → 500 | `server/app.js:23–33` |
| 6 | REACT CATCH: `err.response.data.message` → Alert đỏ | `StudentPanel.jsx:57` |

### Debug (không bắt buộc)

Nếu muốn tự kiểm chứng luồng hoặc trả lời câu hỏi bằng debugger:

1. Mở **thư mục `presentation`** trong VS Code (cấu hình ở `.vscode/launch.json`).
2. `cd server && npm run seed` (3 lớp, 7 sinh viên). Tắt `npm run dev` nếu đang chạy, vì trùng port 5000.
3. `cd client && npm start`.
4. Run and Debug (Ctrl+Shift+D) → **Full stack: Server + React** → F5.
5. Breakpoint gợi ý: GET ở `server/app.js:208` và `218` (xem `req.query`, `filter`); POST ở `StudentPanel.jsx:49`, `server/app.js:27` (xem `err.name`, `err.errors.email.message`) và `StudentPanel.jsx:57`.

Lúc trang vừa tải, breakpoint GET sẽ dừng vài lần với `req.query` rỗng (StrictMode gọi hai lần), và mỗi phím gõ vào ô tìm cũng gửi một request: bấm F5 (Continue) cho qua. Xong thì Shift+F5, chạy lại `npm run seed` nếu đã thêm dữ liệu. Chi tiết: mục "Debug bằng breakpoint" trong README.

---

## Lời dẫn theo slide

### Slide 29: mở đầu Part 5

> "Phần cuối, mình dùng chính ứng dụng Classes + Students để xem một request đi qua từng tầng: Express 5, Mongoose 9, MongoDB local và React."

### Slide 30: EXAMPLE DATABASE

> "Database có hai collection. `students.classId` chỉ lưu ObjectId của lớp: một lớp có nhiều sinh viên, và khi cần thì `populate` thay id bằng thông tin lớp. Mỗi sinh viên chứa luôn object `address` và mảng `grades`. `tuitionFee` là Decimal128, nên lát nữa qua JSON nó sẽ thành `{ $numberDecimal }`."

### Slide 31: EXAMPLE 1 · CORS

> "(1) Trang React chạy ở cổng 3000 còn API ở cổng 5000: khác cổng là khác origin, nên đây là request cross-origin. (2) Trình duyệt gửi request và tự thêm header `Origin: http://localhost:3000`. (3) Ở Express, dòng 17 `app.use(cors({ origin: CLIENT_URL }))` gắn header `Access-Control-Allow-Origin` vào mọi response; `CLIENT_URL` lấy từ `.env`. (4) Response quay về với 200 và header đó. (5) Trình duyệt so header với origin của trang: khớp thì cho JavaScript đọc. Nếu thiếu header, trình duyệt chặn và axios chỉ báo `Network Error`, dù server đã trả lời. Postman không phải trình duyệt nên không kiểm tra bước này: đó là lý do API chạy trong Postman nhưng lỗi trong React. (6) Axios nhận data và React render. Thêm một ý: POST gửi JSON sẽ có một preflight `OPTIONS` hỏi trước method và header, `cors()` cũng trả lời luôn request đó."

### Slide 32: EXAMPLE 2 · GET

Đi theo số trên box, hàng trên rồi hàng dưới.

> "(1) React tạo `params` từ bộ lọc, bỏ các field rỗng. (2) Axios biến nó thành query string: `GET /api/students?classId=...&search=an`. (3) Ở server, handler đọc `req.query`. Giá trị query luôn là chuỗi, nên `String()` chặn client gửi object toán tử như `$ne`, còn `escapeRegex` giúp tìm kiếm an toàn; từ đó dựng ra `filter`. (4) Mongoose `find` theo filter, `populate` thay `classId` bằng mã và tên lớp. (5) `res.json` trả 200, và trên đường ra BSON thành JSON: Date thành chuỗi ISO, Decimal128 thành `$numberDecimal`, ObjectId thành chuỗi. (6) React lưu mảng vào state, bảng render lại và format ngày, tiền để hiển thị."

### Slide 33: EXAMPLE 3 · POST + ERROR HANDLING

> "(1) Form có các ô phẳng, nên `submit` gom street, city, country thành object `address`, và đổi chuỗi rỗng thành `null` vì chuỗi rỗng không ép được sang Date hay Decimal128. (2) `createStudent` gửi `POST /api/students`. (3) Server đọc `req.body`, kiểm tra lớp có tồn tại, rồi gọi `Student.create`. (4) Mongoose chạy validator của schema: dữ liệu hợp lệ thì lưu và trả 201; email `abc` thì báo `ValidationError`. (5) Lỗi rơi vào `handleError`: ValidationError → 400 kèm message `email is invalid`, trùng mã sinh viên (lỗi 11000) → 409, còn lại → 500. (6) Ở React, `catch` đọc `err.response.data.message` để hiện Alert đỏ."

### Slide 34: WRAP-UP

> "Ba điều cần nhớ: request có địa chỉ rõ ràng (params, query, body đi đâu thì Express đọc ở đó), state điều khiển UI (loading, lỗi, thành công rồi tải lại danh sách), và dữ liệu đổi hình dạng (BSON → JSON khi ra, chuỗi trong form → kiểu thật khi vào)."

---

# Phụ lục: demo live (đã bỏ khỏi buổi thuyết trình)

Giữ lại làm phương án dự phòng (ví dụ khi được hỏi thêm và còn thời gian) hoặc để tự tập. Phụ lục nhắc slide theo tên tiêu đề; trên slide, mục cuối của menu giờ là **EXAMPLE** (trước là DEMO).

| Bước | Nội dung | Thời gian |
|---|---|---|
| 0 | Mở đầu, giới thiệu màn hình | 0:30 |
| 1 | Server + database | 1:30 |
| 2 | Test API bằng Postman | 2:30 |
| 3 | Lỗi CORS | 1:30 |
| 4 | React CRUD + tab Network | 3:00 |
| 5 | Lỗi có kiểm soát | 1:00 |

### Bản đồ chỉnh sửa code

Mọi chỗ cần sửa trong lúc demo (các bước còn lại có bảng **Code để chỉ** riêng, chỉ để mở ra giải thích, không sửa). Số dòng tính theo file **hiện tại, chưa sửa gì**. Khi chèn hoặc chuyển code, các dòng bên dưới sẽ bị đẩy xuống, nên nhảy tới dòng bằng **Ctrl+G** hoặc tìm bằng **Ctrl+F** theo cột "Tìm nhanh".

| Bước | File | Dòng | Tìm nhanh (Ctrl+F) | Sửa gì |
|---|---|---|---|---|
| 3 | `server/app.js` | 17 | `app.use(cors` | Comment dòng này, sau đó bỏ comment |
| 6 · TODO 1 | `server/app.js` | 276–279 (route giả) → chuyển lên trên dòng 161 | `/api/classes/search` | Xoá route giả, viết route thật ngay trên `// GET /api/classes/:id` (dòng 161) |
| 6 · TODO 2 | `server/app.js` | 281–288 | `/api/classes/:id/students` | Thay thân route giả bằng handler thật, giữ nguyên chỗ |
| 6 · TODO 4 | `server/app.js` | 295–298 | `/api/students/:id/grades` | Thay thân route giả bằng handler thật, giữ nguyên chỗ |
| 6 · TODO 3 | `server/app.js` | 290–293 (route giả) → chuyển lên trên dòng 234 | `/api/students/top` | Xoá route giả, viết route thật ngay trên `// GET /api/students/:id` (dòng 234) |
| Sự cố: trùng port | `server/.env` | 1 | `PORT=` | `PORT=5001` |
| Sự cố: trùng port | `client/.env` | 2 | `REACT_APP_API_URL=` | `REACT_APP_API_URL=http://localhost:5001/api` |

---

## Chuẩn bị trước buổi thuyết trình (30 phút trước)

### Môi trường

- [ ] MongoDB đang chạy ở `mongodb://127.0.0.1:27017`. Trên Windows, kiểm tra service: `sc query MongoDB` (nếu dừng: `net start MongoDB`, cần quyền admin).
- [ ] `server/.env` và `client/.env` đã tạo từ `.env.example` (không có file `.env` thì code vẫn dùng giá trị mặc định).
- [ ] Đã chạy `npm install` trong cả `server/` và `client/`.
- [ ] Port 3000 và 5000 đang trống (port server ở `server/.env` dòng 1, URL API của React ở `client/.env` dòng 2).

### Dữ liệu và kiểm tra nhanh

```bash
cd server
npm run seed     # Seeded: 3 classes, 7 students
npm run dev      # để chạy, mở terminal khác:
npm run smoke    # kiểm tra toàn bộ CRUD + format, không đụng dữ liệu seed
```

- [ ] `npm run smoke` chạy hết, không có lỗi assert.
- [ ] Chạy lại `npm run seed` ngay trước khi lên trình bày để dữ liệu về đúng 3 lớp, 7 sinh viên (seed **xoá toàn bộ** dữ liệu cũ trong `sdn302_demo`).
- [ ] `server/app.js` **dòng 17** `app.use(cors(...))` đang **bật** (không bị comment).

### Postman: tạo sẵn collection "SDN302 Demo"

| # | Request | Body |
|---|---|---|
| 1 | `GET http://localhost:5000/api/students` | – |
| 2 | `GET http://localhost:5000/api/students?view=formatted` | – |
| 3 | `GET http://localhost:5000/api/classes?view=formatted` | – |
| 4 | `POST http://localhost:5000/api/classes` | raw JSON, xem bên dưới |
| 5 | `GET http://localhost:5000/api/classes/abc` | – |

Body của request 4:

```json
{
  "code": "SE1803",
  "name": "Software Engineering 3",
  "room": "BE-303",
  "startDate": "2026-09-21"
}
```

### Bố trí màn hình

- **Trình duyệt:** tab `http://localhost:3000`, DevTools mở sẵn tab **Network** (lọc `Fetch/XHR`, **tích Disable cache**) và tab **Console**. Zoom 125% để phía dưới nhìn rõ.
- **VS Code:** mở sẵn `server/app.js`, đặt con trỏ ở **dòng 17** `app.use(cors(...))` (Ctrl+G → `17`). Tăng cỡ chữ editor (Ctrl + `=`).
- **Terminal:** một cửa sổ cho server (`npm run dev`), một cho client (`npm start`). Tăng cỡ chữ.
- **MongoDB Compass:** đã kết nối `mongodb://127.0.0.1:27017`, mở sẵn database `sdn302_demo`.
- **Postman:** mở collection ở trên.
- Tắt thông báo (Focus assist / Do not disturb), đóng các tab không liên quan.

---

## Bước 0: Mở đầu (0:30)

**Nối với slide:** 29 PRACTICAL EXAMPLE + SUMMARY → 30 EXAMPLE DATABASE.

**Làm gì:** Đứng ở slide 30, chỉ vào hai collection rồi chuyển sang màn hình demo.

**Nói gì:**
> "Phần demo dùng đúng ứng dụng Classes + Students: Express 5, Mongoose 9, MongoDB local và React (CRA) với React Bootstrap. Database có hai collection: `classes` và `students`. Mỗi sinh viên lưu `classId` trỏ tới `_id` của lớp, cùng một object lồng `address` và một mảng `grades`. Mình sẽ đi theo đúng đường đi của một request: từ database, qua API, tới React."

---

## Bước 1: Server + database (1:30)

**Làm gì:**

1. Terminal server:
   ```bash
   npm run seed
   npm run dev
   ```
2. Mở MongoDB Compass → `sdn302_demo` → `classes`, rồi `students`.
3. Mở một document sinh viên, ví dụ `HE180001 · Nguyễn Văn An`.

**Khán giả thấy gì:**

- `Seeded: 3 classes, 7 students`
- `MongoDB connected: mongodb://127.0.0.1:27017/sdn302_demo`
- `Server running at http://localhost:5000`
- Trong Compass:
  - `classes`: 3 lớp `AI1801`, `SE1801`, `SE1802`.
  - `students`: 7 sinh viên `HE180001` → `HE180007`.
  - Document của An có `dob` kiểu **Date**, `tuitionFee` kiểu **Decimal128**, `classId` kiểu **ObjectId**, `address` là object và `grades` là mảng.

**Nói gì:**
> "Seed đọc hai file JSON trong `server/db/` và nạp vào MongoDB. Trong Compass, các field có kiểu thật của BSON: `dob` là Date, `tuitionFee` là Decimal128, `classId` là ObjectId. Lát nữa qua API, chính những kiểu này sẽ đổi hình dạng khi thành JSON."

---

## Bước 2: Test API bằng Postman (2:30)

**Nối với slide:** BSON → JSON và Same endpoint, two views (Part 4).

**Làm gì và khán giả thấy gì:**

1. **Request 1** `GET /api/students` → **200**. Chỉ vào ba chỗ:
   - `"classId": { "_id": "...", "code": "SE1801", "name": "Software Engineering 1" }`: lớp đã được **populate** thành object.
   - `"dob": "2004-..T00:00:00.000Z"`: Date thành **chuỗi ISO**.
   - `"tuitionFee": { "$numberDecimal": "28500000" }`: Decimal128 thành **object**.
2. **Request 2** `GET /api/students?view=formatted` → **200**. Cùng dữ liệu nhưng server đã format:
   - Có sẵn `id`, `tuitionFeeText: "28.500.000 ₫"`, `dobText`, `age`, `className`, `fullAddress`, `gpa`.
   - Không còn `__v` và `internalNote`.
3. **Request 3** `GET /api/classes?view=formatted` → **200**. Mỗi lớp có `studentCount` và `avgTuitionText`, do MongoDB aggregation (`$lookup`, `$size`, `$avg`) tính.
4. **Request 4** `POST /api/classes` với body JSON → **201 Created**:
   - Response có `_id` mới.
   - `"startDate": "2026-09-21T00:00:00.000Z"`.
5. Bấm **Send lần nữa** (cùng mã `SE1803`) → **409 Conflict**: `{ "message": "Duplicate value: {\"code\":\"SE1803\"}" }`.
6. **Request 5** `GET /api/classes/abc` → **400 Bad Request**: `{ "message": "Invalid _id: abc" }`.

**Code để chỉ (mở trong VS Code nếu được hỏi):**

| Ý | File | Dòng |
|---|---|---|
| `populate` lớp thành object | `server/app.js` | 215 |
| `?view=formatted` → `formatStudent` | `server/app.js` | 217 (hàm `formatStudent` ở dòng 81) |
| Thống kê lớp bằng aggregation | `server/app.js` | 130–144 (`formatClassStats` ở dòng 107) |
| `tuitionFee` kiểu Decimal128 | `server/models/Student.js` | 28 |
| 409 trùng mã / 400 id sai | `server/app.js` | 30 (`err.code === 11000`) / 24 (`CastError`) |

**Nói gì:**
> "Cùng một endpoint `/api/students`: không có query thì trả dữ liệu thô, thêm `?view=formatted` thì server định dạng sẵn, client chỉ việc hiển thị. Lỗi nào cũng trả về JSON có `message` kèm status code đúng nghĩa: 201 khi tạo xong, 409 khi trùng mã, 400 khi id sai định dạng."

> Lớp `SE1803` vừa tạo **để nguyên**, dùng lại ở bước 4.

---

## Bước 3: Lỗi CORS (1:30)

**Nối với slide:** Postman works, so why does React fail? (Part 1).

**Làm gì:**

1. Trong VS Code, mở `server/app.js`, nhảy tới **dòng 17** (Ctrl+G → `17`) và **comment** dòng đó (Ctrl+/):
   ```js
   // app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000' }));
   ```
   Lưu file. `node --watch` tự khởi động lại server (terminal in lại `Server running...`).
2. Chuyển sang trình duyệt, **reload** `http://localhost:3000`.
3. Mở tab **Console**.
4. Quay lại Postman, gửi lại **Request 1**.
5. **Bỏ comment** `server/app.js` **dòng 17** `app.use(cors(...))` (Ctrl+/ lần nữa), lưu, chờ server khởi động lại, reload trình duyệt.

**Khán giả thấy gì:**

- Card **Classes** hiện Alert đỏ `Failed to fetch`.
- Card **Students** hiện `Network Error`, vì axios báo lỗi mạng theo cách khác fetch.
- Console:
  ```
  Access to fetch at 'http://localhost:5000/api/classes' from origin 'http://localhost:3000'
  has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.
  ```
- Postman vẫn **200** như bình thường.
- Sau khi bỏ comment, app chạy lại bình thường.

**Code để chỉ:**

| Ý | File | Dòng |
|---|---|---|
| Dòng bật CORS | `server/app.js` | 17 |
| Origin được phép (`CLIENT_URL`) | `server/.env.example` | 5 |
| React gọi thẳng `localhost:5000` (khác port) | `client/src/api/config.js` | 2 |
| fetch ném `Failed to fetch` → Alert card Classes | `client/src/App.jsx` | 18–20 (Alert: `client/src/components/ClassPanel.jsx` dòng 81) |
| axios ném `Network Error` → Alert card Students | `client/src/components/StudentPanel.jsx` | 25–26 (Alert: dòng 159) |

**Nói gì:**
> "localhost:3000 và localhost:5000 khác port, nên là hai origin khác nhau. Trình duyệt chặn response khi server không trả header `Access-Control-Allow-Origin`. Postman không phải trình duyệt nên không áp dụng CORS. Cách sửa nằm ở **server**: bật `cors()` và chỉ cho phép đúng origin của React, lấy từ `CLIENT_URL` trong `.env`."

> **Cẩn thận:** phải bỏ comment trước khi sang bước 4. Nếu quên, toàn bộ phần React sẽ lỗi.

> **Nếu reload mà data vẫn hiện, không báo lỗi:** đó là do cache. Lần tải trước (khi `cors()` còn bật), trình duyệt đã lưu response kèm header `Access-Control-Allow-Origin`. Khi reload, server trả **304 Not Modified** (xem cột Status trong Network), và trình duyệt dùng lại bản cache có sẵn header đó nên CORS vẫn qua. Chỉ những URL chưa có trong cache (ví dụ khi search `?search=an`) mới bị chặn. Cách xử lý: tích **Disable cache** trong tab Network rồi reload.

---

## Bước 4: React CRUD + tab Network (3:00)

**Nối với slide:** Fetch vs Axios, Where does each request carry its data?, The UI follows the request state.

Mở DevTools tab **Network** (lọc `Fetch/XHR`) và để mở trong suốt bước này. Bấm vào từng request để xem **Headers** (method, URL, status) và **Payload**.

> Ở chế độ dev, React StrictMode chạy `useEffect` hai lần nên có thể thấy request GET lặp đôi. Đây là chuyện bình thường, chỉ xảy ra khi dev (`client/src/index.js` dòng 7, `<StrictMode>`).

### 4a. Classes: dùng fetch

1. Lớp **SE1803** (tạo bằng Postman ở bước 2) đã nằm trong bảng **Classes**.
2. Bấm **Sửa** ở dòng SE1803:
   - Form điền sẵn dữ liệu. Nút chuyển thành **Cập nhật** màu vàng.
   - Đổi **Phòng** thành `BE-304`, bấm **Cập nhật**.
   - Network: `PUT /api/classes/<id>` → **200**. Payload là JSON của form.
3. Bấm **Xoá** ở dòng SE1803, xác nhận hộp thoại:
   - Network: `DELETE /api/classes/<id>` → **204**, không có response body.

**Code để chỉ:** `client/src/api/classApi.js`

| Ý | Dòng |
|---|---|
| Tự đặt header `Content-Type` | 8 |
| DELETE 204 không có body, bỏ qua `res.json()` | 10 |
| fetch không tự throw khi 4xx/5xx, phải kiểm tra `res.ok` | 12 |
| `JSON.stringify` body cho POST / PUT | 17–18 |
| Gọi PUT / POST / DELETE từ form | `client/src/components/ClassPanel.jsx` dòng 25–26, 43 |
| Tải lại danh sách sau khi đổi | `client/src/components/ClassPanel.jsx` dòng 28, 44 → `client/src/App.jsx` dòng 40 |

**Nói gì:**
> "Bảng Classes gọi API bằng `fetch`. Với fetch, ta tự đặt header `Content-Type`, tự `JSON.stringify`, tự kiểm tra `res.ok`. Riêng DELETE trả 204 không có body, nên code không gọi `res.json()`."

### 4b. Students: dùng axios

1. **Lọc theo lớp:** chọn `SE1801` ở ô **Tất cả lớp**.
   - Network: `GET /api/students?classId=6b18ba257219bf741850ded0`.
   - Bảng còn 3 sinh viên.
2. **Tìm theo tên:** gõ `an` vào ô **Tìm theo tên...**.
   - Network: `GET /api/students?classId=...&search=an`.
   - Xoá ô tìm kiếm và chọn lại **Tất cả lớp** khi xong.
3. **Thêm sinh viên** bằng form, nhập:

   | Ô | Giá trị |
   |---|---|
   | MSSV | `HE180008` |
   | Họ tên | `Ngô Gia Bảo` |
   | Email | `bao.ng@example.com` |
   | Ngày sinh | `20/05/2004` |
   | Học phí | `28500000` |
   | Số nhà, đường | `45 Trần Phú` |
   | Thành phố | `Đà Nẵng` |
   | Quốc gia | `Việt Nam` |
   | Lớp | `SE1801` |

   Bấm **Thêm sinh viên**.
   - Network: `POST /api/students` → **201**.
   - Payload cho thấy 3 ô địa chỉ đã được gom thành object lồng `"address": { "street", "city", "country" }`.
   - Sinh viên mới xuất hiện trong bảng. Học phí hiện `28.500.000 ₫`, ngày sinh hiện `20/5/2004`.
4. Cuộn xuống card **Dữ liệu đã format ở server**:
   - Bảng tự tải lại và có HE180008, kèm `Tuổi`, `Địa chỉ` đầy đủ, học phí đã format.
   - Bảng thống kê lớp: SE1801 tăng lên 4 sinh viên.
5. **Sửa** HE180008, đổi học phí thành `30000000`, bấm **Cập nhật**:
   - Network: `PUT /api/students/<id>` → **200**.
6. Mở **Raw JSON từ API** ở card Students để thấy dữ liệu gốc: `_id`, `$numberDecimal`, chuỗi ISO.
7. **Xoá** HE180008, xác nhận:
   - Network: `DELETE /api/students/<id>` → **204**.

**Code để chỉ:**

| Ý | File | Dòng |
|---|---|---|
| `axios.create({ baseURL })` | `client/src/api/studentApi.js` | 5 |
| `params` → query string `?classId=&search=` | `client/src/api/studentApi.js` | 8 |
| POST / PUT / DELETE bằng axios | `client/src/api/studentApi.js` | 9–11 |
| Bỏ field rỗng trước khi gửi query | `client/src/components/StudentPanel.jsx` | 22 |
| Gom 3 ô địa chỉ thành object `address` | `client/src/components/StudentPanel.jsx` | 47–49 |
| Format ở client: Decimal128, Date | `client/src/utils/format.js` | 4–12 (dùng ở `StudentPanel.jsx` dòng 175–176) |
| Format ở server (bảng cuối) | `client/src/api/studentApi.js` dòng 14–15, `client/src/components/ServerFormattedPanel.jsx` dòng 21 |
| Tải lại sau khi đổi | `client/src/components/StudentPanel.jsx` dòng 54–55, 81–82 → `client/src/App.jsx` dòng 30, 41 |

**Nói gì:**
> "Bảng Students dùng axios: `params` tự thành query string, body tự stringify, lỗi 4xx/5xx tự throw. Dữ liệu dạng thô thì client tự format bằng `format.js`. Còn ở bảng cuối, server đã format sẵn nên client chỉ việc hiển thị. Sau mỗi lần tạo, sửa hay xoá, app tải lại danh sách để UI luôn khớp với database."

---

## Bước 5: Lỗi có kiểm soát (1:00)

**Nối với slide:** Controller: read the request, return JSON (Part 1).

1. **Xoá lớp còn sinh viên:** ở card Classes, bấm **Xoá** dòng `SE1801`, xác nhận.
   - Alert đỏ: `Class still has 3 student(s)`.
   - Network: `DELETE /api/classes/...` → **409**.
2. **Email sai định dạng:** ở form Students, nhập:
   - MSSV `HE180009`, Họ tên `Test Email`, Email `abc`, chọn Lớp `SE1801`.
   - Bấm **Thêm sinh viên**.
   - Alert đỏ: `email is invalid`.
   - Network: `POST /api/students` → **400**.
   - Bấm **x** để đóng Alert.

**Code để chỉ:**

| Ý | File | Dòng |
|---|---|---|
| 409 khi lớp còn sinh viên | `server/app.js` | 191 |
| Validator `email is invalid` | `server/models/Student.js` | 26 |
| `ValidationError` → 400 | `server/app.js` | 27–28 |
| axios: đọc `err.response.data.message` | `client/src/utils/format.js` | 18 (gọi ở `StudentPanel.jsx` dòng 57) |
| fetch: lấy `message` khi `!res.ok` | `client/src/api/classApi.js` | 12 (hiện ở `ClassPanel.jsx` dòng 46, 78) |

**Nói gì:**
> "Server không bao giờ để lỗi trôi ra ngoài: mọi lỗi được map thành status code đúng nghĩa (400, 404, 409, 500) và một JSON `{ message }`. Client chỉ việc đọc `message` để hiển thị: với axios là `err.response.data.message`, với fetch thì đọc từ body khi `res.ok` là false."

---

## Bước 6 (tuỳ chọn): Tạo API mới thủ công (~10:00)

Viết 4 API mới ngay trên lớp. Trong `server/app.js`, phần **LIVE CODING** ở cuối file (ngay trên route 404) chỉ có dòng `// TODO n: ...` và route trả dữ liệu giả (mã `TODO1`, `TODO2`...). Yêu cầu và gợi ý nằm ở đây. Lời giải đầy đủ đã test và bảng request Postman nằm trong [live-coding-todos.md](live-coding-todos.md).

Mỗi handler viết theo khung có sẵn ở các route CRUD:

```js
async (req, res) => {
  try {
    // ...
  } catch (err) {
    handleError(res, err); // CastError / ValidationError -> 400, trùng khoá -> 409
  }
}
```

Những thứ đã có sẵn trong `server/app.js`: `Class`, `Student` (dòng 6–7), `handleError` (dòng 23), `escapeRegex` (dòng 37).

> **Thứ tự route:** Express khớp route từ trên xuống. Ở cuối file, `/api/classes/search` và `/api/students/top` bị `/:id` bắt trước nên trả 400 `Invalid _id: search` / `Invalid _id: top`. Viết xong TODO 1 và TODO 3 thì chuyển cả khối lên **ngay trên** `// GET /api/classes/:id` (dòng 161) / `// GET /api/students/:id` (dòng 234). Gọi thử trước khi chuyển để cả lớp thấy lỗi, rồi chuyển và gọi lại. TODO 2 và TODO 4 giữ nguyên chỗ (khác số đoạn path hoặc khác method nên không bị `/:id` bắt).

Thứ tự gợi ý: 1 → 2 → 4 → 3 (thêm điểm trước, rồi xem bảng xếp hạng thay đổi).

### TODO 1: `GET /api/classes/search?name=soft`: tìm lớp theo tên

**Sửa ở đâu:** `server/app.js` dòng 276–279 (route giả, Ctrl+F `/api/classes/search`).
1. Gọi thử `GET /api/classes/search?name=soft` → 400 `Invalid _id: search` (do thứ tự route).
2. Cắt khối dòng 276–279, dán vào **ngay trên dòng 161** `// GET /api/classes/:id`, rồi thay thân route bằng handler thật.
3. Lưu, gọi lại → 200.

Sau bước này, mọi dòng từ 161 trở xuống bị đẩy xuống thêm bằng số dòng của handler (khoảng 10 dòng).

- Đọc `req.query.name`; phải là chuỗi khác rỗng, nếu không trả 400 `{ message: 'name is required' }`.
  Kiểm tra `typeof` còn chặn được `?name[$ne]=x` (Express parse thành object, kiểu NoSQL injection).
- Tìm "chứa" không phân biệt hoa thường:
  `Class.find({ name: { $regex: escapeRegex(name), $options: 'i' } }).sort({ code: 1 })`.
  Không có `escapeRegex` thì tên như `(` làm regex lỗi.
- 200 kèm mảng (không khớp thì `[]`).

### TODO 2: `GET /api/classes/:id/students`: sinh viên của một lớp

**Sửa ở đâu:** `server/app.js` dòng 281–288 trong file gốc (Ctrl+F `/api/classes/:id/students`). Thay thân route giả (khối `res.json({ class: ..., count: 1, students: [...] })`, dòng 283–287) bằng handler thật, giữ nguyên chỗ.

- `Class.findById(req.params.id)`; không có thì 404 `{ message: 'Class not found' }`.
  Id kiểu `abc` ném CastError, `handleError` tự trả 400.
- `Student.find({ classId: found._id }).select('studentCode fullName email').sort({ studentCode: 1 })`.
- 200 `{ class: { _id, code, name }, count: students.length, students }`.

### TODO 4: `POST /api/students/:id/grades`: thêm điểm, body `{ subject, score }`

**Sửa ở đâu:** `server/app.js` dòng 295–298 trong file gốc (Ctrl+F `/api/students/:id/grades`). Thay dòng 297 `res.status(201).json([{ subject: 'TODO4', score: 0 }]);` bằng handler thật, giữ nguyên chỗ.

- `Student.findById(req.params.id)`; không có thì 404 `{ message: 'Student not found' }`.
- Môn đã có trong `student.grades` thì 409 `` { message: `Grade for ${subject} already exists` } ``.
- `student.grades.push({ subject, score })` rồi `await student.save()`.
  `save()` chạy validator của `gradeSchema`: thiếu subject hoặc score ngoài 0–10 → ValidationError → 400.
- 201 kèm `student.grades`.

### TODO 3: `GET /api/students/top?limit=3`: top sinh viên theo GPA (aggregation)

**Sửa ở đâu:** `server/app.js` dòng 290–293 trong file gốc (route giả, Ctrl+F `/api/students/top`).
1. Gọi thử `GET /api/students/top` → 400 `Invalid _id: top`.
2. Cắt khối, dán vào **ngay trên** `// GET /api/students/:id` (dòng 234 trong file gốc; Ctrl+F `// GET /api/students/:id`), rồi viết handler thật.
3. Lưu, gọi lại → 200.

- `limit = parseInt(req.query.limit, 10)`, mặc định 3, giới hạn từ 1 đến 20.
- Pipeline:

```js
Student.aggregate([
  { $match: { 'grades.0': { $exists: true } } },                        // chỉ lấy sinh viên đã có điểm
  { $addFields: { gpa: { $round: [{ $avg: '$grades.score' }, 2] } } },  // GPA do MongoDB tính
  { $sort: { gpa: -1, studentCode: 1 } },
  { $limit: limit },
  { $lookup: { from: 'classes', localField: 'classId', foreignField: '_id', as: 'class' } },
  { $project: { _id: 0, studentCode: 1, fullName: 1, gpa: 1, className: { $arrayElemAt: ['$class.code', 0] } } },
])
```

- 200 kèm mảng.

---

## Kết thúc demo

**Nói gì:**
> "Vừa rồi là một request đi trọn vòng: React gửi request, Express đọc params, query hoặc body, Mongoose làm việc với MongoDB, rồi JSON quay về và React cập nhật state để render. Toàn bộ code ở repo `github.com/toikobi401/SDN302_Presentation_BL`, hướng dẫn chạy nằm trong README."

Chuyển sang slide Wrap-up.

**Sau buổi thuyết trình:** chạy `npm run seed` để đưa dữ liệu về trạng thái ban đầu.

---

## Xử lý sự cố khi đang demo

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý nhanh |
|---|---|---|
| Server in `Cannot connect MongoDB` rồi thoát | MongoDB chưa chạy | `net start MongoDB` (admin), hoặc mở MongoDB Compass để kiểm tra kết nối, rồi `npm run dev` lại |
| `EADDRINUSE: address already in use :::5000` | Có tiến trình khác giữ port 5000 | Đổi `server/.env` dòng 1 thành `PORT=5001` và `client/.env` dòng 2 thành `REACT_APP_API_URL=http://localhost:5001/api`, chạy lại cả hai |
| React báo `Failed to fetch` dù đã bật `cors()` | Server chưa chạy hoặc đang khởi động lại | Xem terminal server; chờ `Server running...` rồi reload |
| Đổi `client/.env` (dòng 2) nhưng React vẫn gọi URL cũ | CRA chỉ đọc `.env` lúc khởi động | Dừng `npm start` (Ctrl+C) và chạy lại |
| POST lần đầu đã báo 409 | `SE1803` hoặc `HE180008` còn từ lần tập trước | `npm run seed` để reset, hoặc đổi sang mã khác |
| Dữ liệu sai lệch sau khi tập | Chưa reset | `npm run seed` |

**Phương án dự phòng:**
- Chụp sẵn màn hình của từng bước (Compass, Postman, Console lỗi CORS, Network) để trình chiếu nếu máy demo gặp sự cố.
- Nếu hết giờ: bỏ bước 4a (Classes), chỉ demo Students; hoặc bỏ phần Sửa ở 4b.

---

## Câu hỏi có thể gặp

- **Vì sao Postman gọi được mà React thì không?** CORS là cơ chế của trình duyệt, Postman không áp dụng. Phải sửa ở server bằng `cors()`, không sửa ở React.
- **Vì sao `tuitionFee` lại là `{ "$numberDecimal": ... }`?** Decimal128 giữ chính xác số tiền, nhưng JSON không có kiểu tương ứng nên Mongoose serialize thành object. Client đổi bằng `Number(v.$numberDecimal)`, hoặc dùng `?view=formatted` để server đổi sẵn.
- **Format ở client hay ở server thì tốt hơn?** Format ở client: API thô, app nào cũng dùng lại được, nhưng mỗi client phải tự lặp lại quy tắc. Format ở server: quy tắc nằm một chỗ, client gọn, và giấu được field nội bộ như `internalNote`.
- **Vì sao xoá lớp lại bị 409?** Controller đếm sinh viên của lớp trước khi xoá để không để lại `classId` trỏ vào lớp không còn tồn tại.
- **fetch và axios khác nhau thế nào trong demo này?** fetch phải tự đặt header, tự stringify, tự kiểm tra `res.ok`. axios làm sẵn những việc đó và throw khi gặp 4xx/5xx.
- **Vì sao trong Network thấy request lặp hai lần?** React StrictMode chạy effect hai lần ở chế độ dev để phát hiện side effect. Bản build production không bị.
