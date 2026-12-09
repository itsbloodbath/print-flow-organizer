export async function downloadChecklistPdf(printPages: HTMLDivElement, title: string) {
  const capture = printPages.cloneNode(true) as HTMLDivElement;
  capture.className = 'pdf-capture';
  document.body.append(capture);

  try {
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ]);
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter', compress: true });
    const { pageSize } = pdf.internal;
    pdf.setProperties({ title });

    const pages = Array.from(capture.querySelectorAll<HTMLElement>('.paper'));
    for (const [index, page] of pages.entries()) {
      const canvas = await html2canvas(page, {
        scale: 3,
        backgroundColor: '#ffffff',
        logging: false,
        ignoreElements: element => element.id === 'root',
      });
      if (index > 0) pdf.addPage();
      pdf.addImage(canvas, 'PNG', 0, 0, pageSize.getWidth(), pageSize.getHeight(), undefined, 'FAST');
      canvas.width = canvas.height = 0;
    }

    const filename = title.replace(/[<>:"/\\|?*]/g, '-').replace(/\s+/g, ' ').trim();
    pdf.save(`${filename}.pdf`);
  } finally {
    capture.remove();
  }
}
