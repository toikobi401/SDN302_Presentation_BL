# SDN302: Gọi API từ React tới Express + MongoDB

Source code demo cho bài thuyết trình SDN302: *"Trình bày cách call API từ React có xử lý database Mongo (bao gồm cả format dữ liệu)"*.

Chủ đề dữ liệu: **Classes** và **Students** (mỗi sinh viên thuộc một lớp), CRUD đầy đủ.

```
React (CRA, :3000)   ──HTTP/JSON──▶  Express (:5000)  ──Mongoose──▶  MongoDB (:27017)
  classApi.js  → fetch                app.js → models           db: sdn302_demo
  studentApi.js → axios
```

## Yêu cầu

- Node.js 18 trở lên
- MongoDB chạy local ở `mongodb://127.0.0.1:27017` (đổi qua `MONGO_URI` trong `server/.env`)

## Chạy demo

```bash
# Terminal 1: server
cd server
cp .env.example .env
npm install
npm run seed      # nạp 3 lớp + 7 sinh viên từ server/db/*.json (xoá dữ liệu cũ trong db sdn302_demo)
npm run dev       # http://localhost:5000

# Terminal 2: client
cd client
cp .env.example .env
npm install
npm start         # http://localhost:3000
```

Biến môi trường (không có `.env` thì code dùng đúng các giá trị mặc định này):

| File | Biến | Mặc định | Ý nghĩa |
|---|---|---|---|
| `server/.env` | `PORT` | `5000` | port của API |
| `server/.env` | `MONGO_URI` | `mongodb://127.0.0.1:27017/sdn302_demo` | chuỗi kết nối MongoDB |
| `server/.env` | `CLIENT_URL` | `http://localhost:3000` | origin được phép gọi API (CORS) |
| `client/.env` | `REACT_APP_API_URL` | `http://localhost:5000/api` | địa chỉ API mà React gọi tới (CRA chỉ đọc biến có tiền tố `REACT_APP_`; sửa xong phải chạy lại `npm start`) |

Kiểm tra nhanh API trước khi thuyết trình (server đang chạy): `cd server && npm run smoke`.

## Debug bằng breakpoint (VS Code)

1. Mở **thư mục `presentation`** trong VS Code (file cấu hình: `.vscode/launch.json`).
2. Tắt `npm run dev` của server nếu đang chạy (trùng port 5000). Chạy `cd client && npm start`.
3. Run and Debug (Ctrl+Shift+D) → chọn **Full stack: Server + React** → F5. VS Code chạy server ở chế độ debug và mở một cửa sổ Chrome riêng tới `localhost:3000`.

Breakpoint gợi ý để theo dõi dữ liệu đi qua từng tầng:

| Luồng | Tầng | File | Dòng | Xem gì |
|---|---|---|---|---|
| GET danh sách sinh viên | React | `client/src/components/StudentPanel.jsx` | 23 | `params` lọc gửi đi |
| | axios | `client/src/api/studentApi.js` | 8 | request `/students?classId=&search=` |
| | Express | `server/app.js` | 208 | `req.query` |
| | Mongoose | `server/app.js` | 218 | document sau `populate` (Date, Decimal128, ObjectId) |
| | React | `client/src/components/StudentPanel.jsx` | 23 | `res.data` đã thành JSON (ISO string, `$numberDecimal`) |
| POST thêm sinh viên | React | `client/src/components/StudentPanel.jsx` | 49 | `body` với `address` đã gom thành object |
| | Express | `server/app.js` | 227 | `req.body` |
| | Mongoose | `server/app.js` | 228 | `Student.create` chạy validator |
| | Express (lỗi) | `server/app.js` | 23 | `err.name`: `ValidationError` → 400, `code 11000` → 409 |
| | React (lỗi) | `client/src/components/StudentPanel.jsx` | 57 | `err.response.data.message` |

## Cấu trúc

```
server/
  app.js                    toàn bộ API trong 1 file: cors(), express.json(), handleError, formatters,
                            route CRUD (201, 204, 400, 404, 409), 4 route TODO live coding, 404 JSON
  config/db.js              kết nối MongoDB
  models/Class.js           code, name, room, startDate (Date)
  models/Student.js         studentCode, fullName, email, dob (Date), tuitionFee (Decimal128), classId (ref Class)
  db/classes.json           dữ liệu mẫu collection classes (MongoDB Extended JSON)
  db/students.json          dữ liệu mẫu collection students
  seed.js                   nạp db/*.json vào MongoDB
  smoke-test.js             kiểm tra CRUD và format JSON bằng assert
client/                     Create React App (react-scripts) + React Bootstrap
  public/index.html
client/src/
  index.js                  entry, import bootstrap.min.css
  api/classApi.js           CRUD bằng fetch
  api/studentApi.js         CRUD bằng axios
  utils/format.js           xử lý Decimal128, Date, lỗi axios
  components/               ClassPanel, StudentPanel, RawJson (xem JSON gốc)
```

## API

| Method | Endpoint | Dữ liệu gửi đi | Express đọc ở | Kết quả |
|---|---|---|---|---|
| GET | `/api/classes` | – | – | 200, mảng lớp |
| GET | `/api/classes/:id` | params | `req.params.id` | 200 / 404 / 400 (id sai định dạng) |
| POST | `/api/classes` | body JSON | `req.body` | 201 / 400 / 409 (trùng mã) |
| PUT | `/api/classes/:id` | params + body | `req.params`, `req.body` | 200 / 400 / 404 |
| DELETE | `/api/classes/:id` | params | `req.params.id` | 204 / 404 / 409 (lớp còn sinh viên) |
| GET | `/api/students?classId=&search=` | query | `req.query` | 200, mảng sinh viên (đã populate lớp) |
| GET | `/api/students?view=formatted` | query | `req.query.view` | 200, sinh viên đã được server định dạng (xem bên dưới) |
| GET | `/api/classes?view=formatted` | query | `req.query.view` | 200, thống kê lớp bằng aggregation: `studentCount`, `avgTuition` |
| GET | `/api/students/:id` | params | `req.params.id` | 200 / 404 |
| POST | `/api/students` | body JSON | `req.body` | 201 / 400 |
| PUT | `/api/students/:id` | params + body | `req.params`, `req.body` | 200 / 400 / 404 |
| DELETE | `/api/students/:id` | params | `req.params.id` | 204 / 404 |

Lỗi luôn trả về dạng `{ "message": "..." }`.

## Dữ liệu mẫu (`server/db/`)

Mỗi file là một collection, viết theo **MongoDB Extended JSON** để giữ kiểu dữ liệu khi import:

```json
{
  "_id": { "$oid": "6b18ba257219bf741850ded5" },
  "dob": { "$date": "2004-11-02T00:00:00Z" },
  "tuitionFee": { "$numberDecimal": "14250000.50" },
  "classId": { "$oid": "6b18ba257219bf741850ded0" }
}
```

Nếu viết JSON thường (`"dob": "2004-11-02"`), MongoDB sẽ lưu thành string chứ không phải Date. `_id` cố định nên ID dùng trong Postman không đổi sau mỗi lần seed.

Ba cách nạp dữ liệu: `npm run seed`, MongoDB Compass (Add Data → Import JSON), hoặc
`mongoimport --db sdn302_demo --collection classes --jsonArray --file server/db/classes.json`.
Riêng hai cách sau không tự thêm `createdAt`, `updatedAt`, `__v`.

## Format dữ liệu: MongoDB (BSON) → JSON

Một sinh viên khi trả về từ `GET /api/students`:

```json
{
  "_id": "6b18baa8b0d4d0cb58f71a4b",
  "studentCode": "HE180003",
  "fullName": "Lê Hoàng Cường",
  "dob": "2004-11-02T00:00:00.000Z",
  "tuitionFee": { "$numberDecimal": "14250000.50" },
  "classId": { "_id": "6b18ba257219bf741850ded2", "code": "SE1801", "name": "Software Engineering 1" },
  "createdAt": "2026-12-09T02:19:20.401Z",
  "updatedAt": "2026-12-09T02:19:20.401Z",
  "__v": 0
}
```

| Kiểu trong MongoDB | Thành gì trong JSON | Client xử lý |
|---|---|---|
| `ObjectId` | chuỗi `"6b18..."` | dùng `_id` (không phải `id`), làm `key` khi render list |
| `Date` | chuỗi ISO `"2004-11-02T00:00:00.000Z"` | `new Date(iso).toLocaleDateString()`; `input type="date"` cần `iso.slice(0, 10)` |
| `Decimal128` | object `{ "$numberDecimal": "..." }` | `Number(value.$numberDecimal)` |
| Ref chưa populate | chuỗi id | `s.classId` là string |
| Ref đã populate | object | `s.classId.code`; khi sửa phải lấy lại `s.classId._id` |
| `__v`, `createdAt`, `updatedAt` | thêm tự động | bỏ qua hoặc hiển thị |

Xem trực tiếp trong app: mở mục **Raw JSON từ API** ở mỗi bảng.

## Format ở server: `?view=formatted`

Cùng một endpoint, thêm `?view=formatted` thì server tự định dạng dữ liệu (hàm `formatStudent` / `formatClassStats` trong `server/app.js`). Client chỉ việc hiển thị (bảng "Dữ liệu đã format ở server" trong app).

| Raw (`GET /api/students`) | Formatted (`?view=formatted`) |
|---|---|
| `_id`, `__v`, `createdAt`, `updatedAt`, `internalNote` | chỉ còn `id`; field nội bộ bị ẩn (whitelist) |
| `tuitionFee: { "$numberDecimal": "28500000" }` | `tuitionFee: 28500000`, `tuitionFeeText: "28.500.000 ₫"` |
| `dob: "2004-03-12T00:00:00.000Z"` | `dobText: "12/03/2004"`, `age: 22` |
| `classId: { _id, code, name }` | `classId: "6b18…"`, `className: "SE1801"` |
| `address: { street, city, country }` (có thể thiếu field) | `address` luôn đủ 3 field (thiếu là `null`) + `fullAddress` |
| `grades: [{ subject, score }]` | `grades` sắp theo điểm giảm dần + `gpa` |

`GET /api/classes?view=formatted` dùng `$lookup` + `$size` + `$avg` để MongoDB tự đếm số sinh viên và tính học phí trung bình mỗi lớp.

## Kịch bản demo

Buổi thuyết trình dùng slide ví dụ (code + ảnh debug) thay cho demo live: xem [demo-script.md](demo-script.md). Các bước demo live dưới đây (chi tiết ở phụ lục của demo-script) giữ làm dự phòng.

1. **Server + database:** `npm run seed`, `npm run dev`, mở MongoDB Compass xem collection `classes`, `students`.
2. **Test bằng Postman:** `GET /api/students` (populate, Date, Decimal128), `POST /api/classes` với body JSON (201), POST lại cùng mã (409), `GET /api/classes/abc` (400).
3. **Lỗi CORS:** comment dòng `app.use(cors(...))` trong `server/app.js`, reload React. Console báo lỗi CORS trong khi Postman vẫn gọi được. Bỏ comment để app chạy lại.
4. **React CRUD:** thêm, sửa, xoá lớp (fetch) và sinh viên (axios). Mở tab Network để xem method, query string, request body, status 201/204.
5. **Lỗi có kiểm soát:** xoá lớp còn sinh viên (409), nhập email sai (400 từ validator). Thông báo lấy từ `message` trong JSON lỗi.
