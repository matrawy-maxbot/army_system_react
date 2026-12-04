import { PDFDocument } from 'pdf-lib';
import fs from 'fs';

const filePath = 'C:\\Users\\moham\\OneDrive\\Desktop\\army_system_react\\storage\\2026\\12\\da1ebd4caed283ea528032f2146054f4.pdf';

console.log('Testing PDF file:', filePath);
console.log('File exists:', fs.existsSync(filePath));

try {
  const buffer = await fs.promises.readFile(filePath);
  console.log('Buffer length:', buffer.length);
  
  const pdf = await PDFDocument.load(buffer);
  const pageCount = pdf.getPageCount();
  
  console.log('✅ Success! Page count:', pageCount);
} catch (error) {
  console.error('❌ Error:', error.message);
  console.error(error.stack);
}
