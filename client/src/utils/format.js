// MongoDB types after JSON serialization

// Decimal128 -> { "$numberDecimal": "28500000" }
export const decimalToNumber = (value) => (value == null ? null : Number(value.$numberDecimal ?? value));

export const formatMoney = (value) => {
  const n = decimalToNumber(value);
  return n == null ? '' : `${n.toLocaleString('vi-VN')} ₫`;
};

// Date -> ISO string "2004-03-12T00:00:00.000Z"
export const formatDate = (iso) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : '');

// <input type="date"> needs "yyyy-mm-dd"
export const toDateInput = (iso) => (iso ? iso.slice(0, 10) : '');

// axios: server error is in err.response.data; fetch (classApi) already throws Error(message)
export const errorMessage = (err) => err.response?.data?.message ?? err.message;
