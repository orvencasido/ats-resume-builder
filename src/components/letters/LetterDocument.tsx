import { Document, Page, Text, View } from '@react-pdf/renderer';
import type { Letter } from '../../services/letterService';

export function LetterDocument({ content }: Pick<Letter, 'content'>) {
  const { title, name, email, phone, date, recipient, company, role, body } = content;
  const contact = [email, phone].filter(Boolean).join('   |   ');
  const text = body.trim().replace(/\[(position|company)\]/g, (token, key) =>
    (key === 'position' ? role : company).trim() || token
  );
  return (
    <Document title={title}>
      <Page size="A4" style={{ padding: 64, fontFamily: 'Helvetica', fontSize: 11, lineHeight: 1.5, color: '#181818' }}>
        {name && <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 19, lineHeight: 1.4 }}>{name}</Text>}
        {contact && <Text style={{ fontSize: 10, marginTop: name ? 12 : 0 }}>{contact}</Text>}
        {date && <Text style={{ marginTop: 24 }}>{date}</Text>}
        {company && <Text style={{ marginTop: 18 }}>{company}</Text>}
        {role && <Text style={{ marginTop: 16, fontFamily: 'Helvetica-Bold' }}>Application for {role}</Text>}
        <Text style={{ marginVertical: 16 }}>Dear {recipient.trim() || 'Hiring Manager'},</Text>
        <Text orphans={3} widows={3}>{text}</Text>
        <View wrap={false} style={{ marginTop: 20 }}>
          <Text>Sincerely,</Text>
          <Text>{name}</Text>
        </View>
      </Page>
    </Document>
  );
}
