// Các kiểu MongoDB sau khi qua JSON

// Decimal128 -> { "$numberDecimal": "28500000" }
export const decimalToNumber = (value) => (value == null ? null : Number(value.$numberDecimal ?? value));

export const formatMoney = (value) => {
  const n = decimalToNumber(value);
  return n == null ? '' : `${n.toLocaleString('vi-VN')} ₫`;
};

// Date -> chuỗi ISO "2004-03-12T00:00:00.000Z"
export const formatDate = (iso) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : '');

// <input type="date"> cần "yyyy-mm-dd"
export const toDateInput = (iso) => (iso ? iso.slice(0, 10) : '');

// axios: lỗi server nằm ở err.response.data; fetch (classApi) đã tự tạo Error(message)
export const errorMessage = (err) => err.response?.data?.message ?? err.message;
