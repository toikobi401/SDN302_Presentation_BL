# Live coding: tạo API mới (TODO 1 → 4)

Phần demo tự viết API ngay trên lớp, theo kiểu TODO của bài JWT/OAuth.

**Trong code đã có sẵn:**
- Toàn bộ server nằm trong một file `server/app.js`.
- 4 route đã khai báo sẵn ở **cuối** `app.js` (phần LIVE CODING, ngay trên route 404) bằng `app.get` / `app.post`. Mỗi route trả **dữ liệu giả** có cùng cấu trúc với response thật (mã `TODO1`, `TODO2`...), nhìn vào là biết route nào chưa làm. Mỗi route chỉ có một dòng `// TODO n: ...`; yêu cầu và gợi ý nằm ở Bước 6 của [demo-script.md](demo-script.md).
- **Thứ tự route:** Express khớp route từ trên xuống. Ở cuối file, `/api/classes/search` và `/api/students/top` bị `/:id` bắt trước, nên trả 400 `Invalid _id: search` / `Invalid _id: top`. TODO 2 và TODO 4 không bị ảnh hưởng (khác số đoạn path, hoặc khác method).
- `handleError`, `escapeRegex`, `Class`, `Student` đều có sẵn ở đầu file.

**Việc khi demo:** thay thân route trả dữ liệu giả bằng handler thật (TODO 1 và 3: chuyển cả khối lên **trên** `app.get('/api/.../:id', ...)` cùng nhóm), lưu file (`npm run dev` tự restart), rồi test bằng Postman.

| TODO | Endpoint | Kỹ thuật minh hoạ | Thời gian |
|---|---|---|---|
| 1 | `GET /api/classes/search?name=` | `req.query`, regex không phân biệt hoa thường, escape input, 400 | 2' |
| 2 | `GET /api/classes/:id/students` | route lồng, `req.params`, 404, `select` field | 2' |
| 3 | `GET /api/students/top?limit=` | aggregation: `$avg`, `$sort`, `$limit`, `$lookup` | 3' |
| 4 | `POST /api/students/:id/grades` | thêm phần tử vào mảng, validator của schema, 201, 409 | 3' |

Thứ tự gợi ý là 1 → 2 → 4 → 3: làm TODO 4 trước TODO 3 để thêm điểm cho một sinh viên, rồi thấy ngay bảng xếp hạng thay đổi.

**Trước khi demo:** chạy `npm run seed` để có dữ liệu chuẩn (3 lớp, 7 sinh viên), rồi gọi thử 4 endpoint: TODO 2 trả 200 dữ liệu giả, TODO 4 trả 201 dữ liệu giả, còn TODO 1 và 3 trả 400 `Invalid _id: ...` (do thứ tự route, xem trên).

> Lời giải bên dưới đã được chạy thử trên dữ liệu seed. Kết quả ghi trong phần "Test" là kết quả thật.

---

## TODO 1: Tìm lớp theo tên

**File:** `server/app.js`. `escapeRegex` đã có ở phần SETUP. Xoá route giả `app.get('/api/classes/search', ...)` ở cuối file, rồi viết route thật **ngay trên** `app.get('/api/classes/:id', ...)`:

```js
app.get('/api/classes/search', async (req, res) => {
  try {
    const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';
    if (!name) return res.status(400).json({ message: 'name is required' });
    const classes = await Class.find({ name: { $regex: escapeRegex(name), $options: 'i' } }).sort({ code: 1 });
    res.json(classes);
  } catch (err) {
    handleError(res, err);
  }
});
```

**Test (Postman):**

| Request | Kết quả |
|---|---|
| `GET /api/classes/search?name=soft` | 200, 2 lớp: SE1801, SE1802 |
| `GET /api/classes/search?name=ENG` | 200, 2 lớp như trên (không phân biệt hoa thường) |
| `GET /api/classes/search?name=(` | 200, `[]`. Không có escape thì ký tự `(` làm regex lỗi |
| `GET /api/classes/search` | 400 `{ "message": "name is required" }` |

**Nói gì:**
> "Query string luôn là chuỗi, nhưng Express có thể parse `?name[$ne]=x` thành object. Kiểm tra `typeof` chặn được kiểu NoSQL injection này. Còn `escapeRegex` giúp người dùng gõ ký tự đặc biệt mà không làm hỏng regex."

**Điểm demo thứ tự route:** trước khi chuyển, gọi `GET /api/classes/search?name=soft` khi route còn ở cuối file → 400 `Invalid _id: search`. Lý do là Express khớp route theo thứ tự khai báo: `/api/classes/:id` đứng trước nên `search` bị hiểu là một id. Chuyển khối lên trên `/:id` rồi gọi lại → 200.

---

## TODO 2: Danh sách sinh viên của một lớp

**File:** `server/app.js`. Thay route giả `app.get('/api/classes/:id/students', ...)` ở cuối file (giữ nguyên vị trí) bằng:

```js
app.get('/api/classes/:id/students', async (req, res) => {
  try {
    const found = await Class.findById(req.params.id);
    if (!found) return res.status(404).json({ message: 'Class not found' });
    const students = await Student.find({ classId: found._id })
      .select('studentCode fullName email')
      .sort({ studentCode: 1 });
    res.json({ class: { _id: found._id, code: found.code, name: found.name }, count: students.length, students });
  } catch (err) {
    handleError(res, err);
  }
});
```

**Test:**

| Request | Kết quả |
|---|---|
| `GET /api/classes/6b18ba257219bf741850ded0/students` | 200, `class.code = "SE1801"`, `count: 3` (An, Bình, Cường) |
| `GET /api/classes/6b18ba257219bf741850deff/students` | 404 `{ "message": "Class not found" }` |
| `GET /api/classes/abc/students` | 400 `{ "message": "Invalid _id: abc" }` |

**Nói gì:**
> "Route lồng `/classes/:id/students` đọc id từ `req.params`. Phân biệt rõ hai lỗi: id đúng định dạng nhưng không tồn tại thì 404, id sai định dạng thì 400. `select` chỉ lấy đủ field cần dùng, response gọn hơn."

---

## TODO 4: Thêm điểm cho sinh viên

**File:** `server/app.js`. Thay route giả `app.post('/api/students/:id/grades', ...)` ở cuối file (giữ nguyên vị trí) bằng:

```js
app.post('/api/students/:id/grades', async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ message: 'Student not found' });
    const { subject, score } = req.body;
    if (typeof subject === 'string' && student.grades.some((g) => g.subject === subject.trim())) {
      return res.status(409).json({ message: `Grade for ${subject.trim()} already exists` });
    }
    student.grades.push({ subject, score });
    await student.save(); // chạy validator của gradeSchema: bắt buộc subject, score 0-10
    res.status(201).json(student.grades);
  } catch (err) {
    handleError(res, err);
  }
});
```

**Test** với sinh viên **Vũ Đức Khang** (`6b18ba257219bf741850ded8`), người chưa có điểm nào. Mỗi request gửi body JSON:

| Request | Body | Kết quả |
|---|---|---|
| `POST /api/students/6b18ba257219bf741850ded8/grades` | `{ "subject": "SDN302", "score": 9.5 }` | 201 `[{ "subject": "SDN302", "score": 9.5 }]` |
| Gửi lại y hệt | như trên | 409 `{ "message": "Grade for SDN302 already exists" }` |
| như trên | `{ "subject": "PRN212", "score": 11 }` | 400 `{ "message": "score must be 0-10" }` |
| như trên | `{ "score": 5 }` | 400 `{ "message": "subject is required" }` |
| `POST /api/students/6b18ba257219bf741850deff/grades` | `{ "subject": "X", "score": 5 }` | 404 `{ "message": "Student not found" }` |

**Nói gì:**
> "Không cần tự viết validate: `save()` chạy validator khai báo trong `gradeSchema` (subject bắt buộc, score từ 0 đến 10), lỗi rơi vào `handleError` và thành 400. Thêm một điểm là tạo một tài nguyên con, nên dùng POST và trả 201. Trùng môn thì 409."

---

## TODO 3: Top sinh viên theo GPA

**File:** `server/app.js`. Xoá route giả `app.get('/api/students/top', ...)` ở cuối file, rồi viết route thật **ngay trên** `app.get('/api/students/:id', ...)` (lý do giống TODO 1):

```js
app.get('/api/students/top', async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 3, 1), 20);
    const top = await Student.aggregate([
      { $match: { 'grades.0': { $exists: true } } },
      { $addFields: { gpa: { $round: [{ $avg: '$grades.score' }, 2] } } },
      { $sort: { gpa: -1, studentCode: 1 } },
      { $limit: limit },
      { $lookup: { from: 'classes', localField: 'classId', foreignField: '_id', as: 'class' } },
      { $project: { _id: 0, studentCode: 1, fullName: 1, gpa: 1, className: { $arrayElemAt: ['$class.code', 0] } } },
    ]);
    res.json(top);
  } catch (err) {
    handleError(res, err);
  }
});
```

**Test** (dữ liệu seed, chưa thêm điểm cho Khang):

| Request | Kết quả |
|---|---|
| `GET /api/students/top` | 200: Hoàng Thu Hà 9.5 (SE1802), Trần Thị Bình 8.67 (SE1801), Nguyễn Văn An 8.17 (SE1801) |
| `GET /api/students/top?limit=2` | 200, 2 người đầu |
| `GET /api/students/top?limit=abc` | 200, mặc định 3 người |
| `GET /api/students/top?limit=999` | 200, tối đa 20 (seed chỉ có 6 người có điểm) |

Nếu đã làm TODO 4 (Khang có SDN302 = 9.5), Khang sẽ xuất hiện ở vị trí thứ 2. Khang và Hà cùng 9.5 nên xếp theo MSSV: HE180005 đứng trước HE180006.

**Nói gì:**
> "GPA không lưu trong database mà để MongoDB tính bằng aggregation: lọc người có điểm, `$avg` mảng điểm, sắp xếp, giới hạn số lượng, rồi `$lookup` sang `classes` để lấy mã lớp. `limit` lấy từ query là chuỗi, nên phải parse và giới hạn trong khoảng 1 đến 20 để client không lấy quá nhiều."

---

## Sau khi demo

- `npm run seed` để xoá điểm vừa thêm.
- Muốn giữ code đã làm thì commit. Muốn đưa repo về lại trạng thái TODO thì: `git checkout -- server/app.js`.
- Nếu đang demo mà gõ sai, quá thời gian: copy nguyên khối lời giải từ file này để chạy tiếp.
