// Hiện nguyên JSON API trả về: để thấy _id, Date, Decimal128, populate
export default function RawJson({ data }) {
  return (
    <details className="raw">
      <summary>Raw JSON từ API</summary>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </details>
  );
}
