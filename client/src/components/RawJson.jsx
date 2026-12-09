import { Accordion } from 'react-bootstrap';

// Show the raw JSON returned by the API: _id, Date, Decimal128, populate
export default function RawJson({ data }) {
  return (
    <Accordion className="mt-3">
      <Accordion.Item eventKey="raw">
        <Accordion.Header>Raw JSON từ API</Accordion.Header>
        <Accordion.Body className="p-0">
          <pre className="bg-dark text-light small m-0 p-3 overflow-auto" style={{ maxHeight: 360 }}>
            {JSON.stringify(data, null, 2)}
          </pre>
        </Accordion.Body>
      </Accordion.Item>
    </Accordion>
  );
}
