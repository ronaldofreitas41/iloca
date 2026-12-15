import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Proposta, EntregaPdf, OrientacaoPdf, Rgb } from "@/lib/types";
import { entregarPdf } from "@/lib/pdf/entrega";
import { corEmpresaRgb } from "@/lib/pdf/cores";
import {
  filtrarFrases,
  frasesDoGrupo,
  garantiaDoTurno,
  garantiasDaProposta,
  linhasDoTexto,
  montarClausulaPrazo,
  tituloProposta,
} from "@/lib/proposta-textos";

export function generatePropostaPDF(
  proposta: Proposta,
  modo: EntregaPdf = "baixar",
  orientacao: OrientacaoPdf = "landscape",
) {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: orientacao });
  const retrato = orientacao === "portrait";
  const red: Rgb = corEmpresaRgb(proposta.empresaEmitente?.cor_primaria, [196, 61, 11]);
  const dark: Rgb = [65, 65, 65];
  const gray: Rgb = [105, 105, 105];
  const lightLine: Rgb = [225, 225, 225];
  const gold: Rgb = [181, 139, 0];
  const margin = 17;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - margin * 2;
  const footerHeight = 18;
  const footerTop = pageHeight - footerHeight;
  const pageBottom = footerTop - 4;
  let currentY = 18;

  const value = (item: unknown, fallback = "-") =>
    item === undefined || item === null || item === "" ? fallback : String(item);

  const formatCurrency = (item?: number | string | null) => {
    if (item === undefined || item === null || item === "") return "-";
    const amount = Number(item);
    return Number.isFinite(amount)
      ? `R$ ${amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : "-";
  };

  const formatDate = (item?: string | null) => {
    if (!item) return "-";
    const brazilian = item.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (brazilian) return item.slice(0, 10);
    const iso = item.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : item;
  };

  const addPage = () => {
    doc.addPage("a4", orientacao);
    currentY = 19;
  };

  const empresa = proposta.empresaEmitente;
  const nomeEmpresa =
    empresa?.razao_social ||
    empresa?.nome ||
    proposta.emitente ||
    "";
  const documentosEmpresa = [
    empresa?.cpf ? `CPF: ${empresa.cpf}` : "",
    empresa?.cnpj || (!empresa && proposta.emitenteCnpj) ? `CNPJ: ${empresa?.cnpj || proposta.emitenteCnpj}` : "",
  ].filter(Boolean);
  const enderecoEmpresa = [
    // proposta manual: só a cidade digitada
    empresa ? "" : proposta.emitenteCidade,
    empresa?.endereco,
    [empresa?.cidade, empresa?.estado].filter(Boolean).join("/"),
    empresa?.cep ? `CEP: ${empresa.cep}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const contatoEmpresa = [
    empresa?.telefone,
    empresa?.email,
    empresa?.inscricao_estadual
      ? `Inscrição estadual: ${empresa.inscricao_estadual}`
      : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const dadosEmpresa = [enderecoEmpresa, contatoEmpresa]
    .filter(Boolean)
    .join(" · ");

  const ensureSpace = (height: number) => {
    if (currentY + height > pageBottom) addPage();
  };

  const drawParagraph = (
    content: string,
    options: {
      size?: number;
      color?: Rgb;
      bold?: boolean;
      gap?: number;
      indent?: number;
      keepTogether?: boolean;
    } = {},
  ) => {
    const {
      size = 9.5,
      color = dark,
      bold = false,
      gap = 3,
      indent = 0,
      keepTogether = false,
    } = options;
    const lineHeight = size * 0.48;

    if (keepTogether) {
      const height = paragraphHeight(content, size, gap, bold, indent);
      const availablePageHeight = pageBottom - 19;
      if (
        height <= availablePageHeight &&
        currentY + height > pageBottom
      ) {
        addPage();
      }
    }

    for (const paragraph of content.split("\n")) {
      if (!paragraph.trim()) {
        currentY += lineHeight * 0.7;
        continue;
      }

      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(size);
      const wrapped = doc.splitTextToSize(paragraph, contentWidth - indent);
      const maxLinesPerPage = Math.floor((pageBottom - 19) / lineHeight);
      if (
        wrapped.length <= maxLinesPerPage &&
        currentY + wrapped.length * lineHeight > pageBottom
      ) {
        addPage();
      }

      let offset = 0;
      while (offset < wrapped.length) {
        const availableLines = Math.floor((pageBottom - currentY) / lineHeight);
        if (availableLines < 1) {
          addPage();
          continue;
        }

        const chunk = wrapped.slice(offset, offset + availableLines);
        doc.setTextColor(...color);
        doc.text(chunk, margin + indent, currentY);
        currentY += chunk.length * lineHeight;
        offset += chunk.length;
        if (offset < wrapped.length) addPage();
      }
      currentY += gap;
    }
  };

  const paragraphHeight = (
    content: string,
    size: number,
    gap: number,
    bold = false,
    indent = 0,
  ) =>
    content.split("\n").reduce((height, paragraph) => {
      if (!paragraph.trim()) return height + size * 0.48 * 0.7;
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(size);
      const lines = doc.splitTextToSize(
        paragraph,
        contentWidth - indent,
      ).length;
      return height + lines * size * 0.48 + gap;
    }, 0);

  const sectionTitle = (title: string) => {
    ensureSpace(12);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.setTextColor(...red);
    doc.text(title.toUpperCase(), margin + 3, currentY + 5);
    currentY += 11;
  };

  const drawHeader = () => {
    const logo = proposta.empresaLogo;
    let logoDrawn = false;
    if (logo?.startsWith("data:image/")) {
      try {
        const { width, height, fileType } = doc.getImageProperties(logo);
        if (width > 0 && height > 0) {
          const scale = Math.min(60 / width, 20 / height);
          const logoWidth = width * scale;
          const logoHeight = height * scale;
          const format =
            fileType === "JPG" ? "JPEG" : fileType;
          doc.addImage(
            logo,
            format,
            margin + (60 - logoWidth) / 2,
            12 + (20 - logoHeight) / 2,
            logoWidth,
            logoHeight,
            undefined,
            "FAST",
          );
          logoDrawn = true;
        }
      } catch {
        logoDrawn = false;
      }
    }

    if (!logoDrawn) {
      doc.setFont("helvetica", "bolditalic");
      // sem logo: o nome da própria empresa emitente no lugar
      doc.setFontSize(13);
      doc.setTextColor(...red);
      doc.text(doc.splitTextToSize(nomeEmpresa.toUpperCase(), 60).slice(0, 3), margin, 20);
    }

    doc.setFont("helvetica", "bold");
    doc.setTextColor(...red);
    // "PROPOSTA Nº XX — CAMINHÃO PIPA": reduz a fonte até caber ao lado do logo.
    const tituloPdf = tituloProposta(proposta);
    let tamanhoTitulo = 20;
    doc.setFontSize(tamanhoTitulo);
    while (doc.getTextWidth(tituloPdf) > contentWidth - 75 && tamanhoTitulo > 9) {
      tamanhoTitulo -= 1;
      doc.setFontSize(tamanhoTitulo);
    }
    doc.text(tituloPdf, pageWidth - margin, 23, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...gray);
    doc.text("PROPOSTA DE LOCAÇÃO · VEÍCULOS & EQUIPAMENTOS", pageWidth - margin, 31, { align: "right" });
    doc.setDrawColor(...red);
    doc.setLineWidth(1.2);
    doc.line(margin, 39, pageWidth - margin, 39);
  };

  const drawInfoCard = () => {
    const top = currentY;
    const height = retrato ? 66 : 49;
    const half = contentWidth / 2;
    const col = contentWidth / 4;
    doc.setDrawColor(...lightLine);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, top, contentWidth, height, 3, 3, "S");

    const field = (label: string, item: unknown, x: number, y: number, width: number) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.2);
      doc.setTextColor(...gray);
      doc.text(label.toUpperCase(), x, y);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(...dark);
      doc.text(doc.splitTextToSize(value(item), width).slice(0, 1), x, y + 5.5);
    };

    const separador = (y: number) => doc.line(margin + 5, y, pageWidth - margin - 5, y);

    if (retrato) {
      // Em retrato cada linha tem 2 campos, para os textos não serem cortados.
      field("Data", formatDate(proposta.data), margin + 5, top + 7, half - 10);
      field("Validade da proposta", formatDate(proposta.validade), margin + half + 5, top + 7, half - 10);
      doc.setDrawColor(...lightLine);
      separador(top + 17);
      field("Empresa / Solicitante", proposta.contratante, margin + 5, top + 24, half - 10);
      field("E-mail", proposta.email, margin + half + 5, top + 24, half - 10);
      separador(top + 34);
      field("Obra / Cidade", proposta.obra, margin + 5, top + 41, half - 10);
      field("Veículo / Equipamento", proposta.veiculo, margin + half + 5, top + 41, half - 10);
      separador(top + 51);
      field("Modelo", proposta.modelo, margin + 5, top + 58, half - 10);
      field("Placa", proposta.placa || "-", margin + half + 5, top + 58, half / 2 - 10);
      field("Ano", proposta.ano, margin + half + half / 2 + 5, top + 58, half / 2 - 10);
    } else {
      field("Data", formatDate(proposta.data), margin + 5, top + 7, col - 10);
      field("Validade da proposta", formatDate(proposta.validade), margin + col + 5, top + 7, col - 10);
      field("Empresa / Solicitante", proposta.contratante, margin + col * 2 + 5, top + 7, col - 10);
      field("E-mail", proposta.email, margin + col * 3 + 5, top + 7, col - 10);
      doc.setDrawColor(...lightLine);
      separador(top + 17);
      field("Obra / Cidade", proposta.obra, margin + 5, top + 24, half - 10);
      field("Veículo / Equipamento", proposta.veiculo, margin + half + 5, top + 24, half - 10);
      separador(top + 34);
      field("Modelo", proposta.modelo, margin + 5, top + 41, half - 10);
      field("Placa", proposta.placa || "-", margin + half + 5, top + 41, half / 2 - 10);
      field("Ano", proposta.ano, margin + half + half / 2 + 5, top + 41, half / 2 - 10);
    }
    currentY += height + 8;
  };

  const drawFooter = (page: number, total: number) => {
    doc.setFillColor(28, 28, 28);
    doc.rect(0, footerTop, pageWidth, footerHeight, "F");
    doc.setFont("helvetica", "bolditalic");
    doc.setFontSize(9);
    doc.setTextColor(245, 245, 245);
    doc.text(
      doc.splitTextToSize(nomeEmpresa.toUpperCase(), contentWidth).slice(0, 1),
      pageWidth / 2,
      footerTop + 4.5,
      { align: "center" },
    );
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(220, 220, 220);
    const footerIdentity = [
      ...documentosEmpresa,
      enderecoEmpresa,
    ]
      .filter(Boolean)
      .join(" · ");
    if (footerIdentity) {
      doc.text(
        doc.splitTextToSize(footerIdentity, contentWidth - 8).slice(0, 1),
        pageWidth / 2,
        footerTop + 9,
        { align: "center" },
      );
    }
    if (contatoEmpresa) {
      doc.text(
        doc.splitTextToSize(contatoEmpresa, contentWidth - 8).slice(0, 1),
        pageWidth / 2,
        footerTop + 12,
        { align: "center" },
      );
    }
    doc.setFontSize(6.5);
    doc.setTextColor(180, 180, 180);
    doc.text(value(proposta.numero, "Proposta"), margin, footerTop + 16);
    doc.text(`Pág. ${page} de ${total}`, pageWidth - margin, footerTop + 16, {
      align: "right",
    });
  };

  drawHeader();
  currentY = 49;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...gray);
  const greeting = "Prezado(a) ";
  doc.text(greeting, margin, currentY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...red);
  doc.text(value(proposta.contratante), margin + doc.getTextWidth(greeting), currentY);
  currentY += 6;
  drawParagraph(
    `É com satisfação que a ${nomeEmpresa} apresenta sua proposta comercial para locação, elaborada com as melhores condições para atender às necessidades da sua operação.`,
    { size: 10, gap: 5 },
  );

  drawInfoCard();
  sectionTitle("Valores");

  const allLines = proposta.linhas || [];
  // a garantia já vem preenchida (200 h / 300 h): só entra a linha do turno que tem valor
  const hourlyLines = allLines.filter((item) => Number(item.vh) || Number(item.vm));
  const valueLines = proposta.cobrancaModo === "hora"
    ? hourlyLines.length ? hourlyLines : allLines.slice(0, 1)
    : allLines.slice(0, 1);
  const rows = valueLines.length
    ? valueLines.map((item) => [
        proposta.cobrancaModo === "hora" ? formatCurrency(item.vh) : "-",
        String(proposta.cobrancaModo === "hora" ? item.turno : proposta.turnoFechado || 1),
        proposta.cobrancaModo === "hora"
          ? Number(item.gar) ? `${Number(item.gar).toLocaleString("pt-BR")} HR` : "-"
          : garantiaDoTurno(proposta.turnoFechado) ? `${garantiaDoTurno(proposta.turnoFechado).toLocaleString("pt-BR")} HR` : "-",
        formatCurrency(proposta.cobrancaModo === "hora" ? item.vm : proposta.valorFechado),
        value(proposta.franquia),
      ])
    : [["-", String(proposta.turnoFechado || 1), garantiaDoTurno(proposta.turnoFechado) ? `${garantiaDoTurno(proposta.turnoFechado).toLocaleString("pt-BR")} HR` : "-", formatCurrency(proposta.valorFechado), value(proposta.franquia)]];

  autoTable(doc, {
    startY: currentY,
    head: [["VALOR DA HORA", "TURNO(S)", "GARANTIA", "VALOR MENSAL", "FRANQUIA KM/MÊS"]],
    body: rows,
    theme: "grid",
    margin: { left: margin, right: margin, bottom: 15 },
    styles: {
      font: "helvetica",
      fontSize: 9.5,
      textColor: dark,
      cellPadding: 4,
      lineColor: lightLine,
      lineWidth: 0.25,
      halign: "center",
      valign: "middle",
    },
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [155, 155, 155],
      fontStyle: "bold",
      fontSize: 8,
    },
    bodyStyles: { fontStyle: "bold", minCellHeight: 12 },
    didParseCell: (data) => {
      if (data.section === "body" && (data.column.index === 0 || data.column.index === 3)) {
        data.cell.styles.textColor = red;
      }
    },
  });
  currentY = (doc as any).lastAutoTable.finalY + 8;

  const regime = filtrarFrases(frasesDoGrupo("regime", proposta.frasesPersonalizadas, garantiasDaProposta(proposta)), proposta.frasesExcluidas);
  if (regime.length) sectionTitle("Regime de turnos e medição");
  for (const clause of regime) drawParagraph(clause, { size: 8.8, gap: 4 });

  if (proposta.obs) {
    sectionTitle("Observações");
    drawParagraph(proposta.obs, { size: 10, gap: 4 });
  }

  sectionTitle("Mobilização / Desmobilização");
  drawParagraph(
    proposta.mobilTipo === "mh3"
      ? `Por conta da ${nomeEmpresa || "CONTRATADA"}.`
      : [
          "Por conta da CONTRATANTE.",
          proposta.mobilValor ? `Valor da mobilização: ${formatCurrency(Number(proposta.mobilValor))}.` : "",
          proposta.desmobilValor ? `Valor da desmobilização: ${formatCurrency(Number(proposta.desmobilValor))}.` : "",
        ].filter(Boolean).join("\n"),
    { size: 10 },
  );

  const linhasClausula = filtrarFrases(linhasDoTexto(proposta.clausula?.trim() ? proposta.clausula : montarClausulaPrazo(proposta)), proposta.frasesExcluidas);
  if (linhasClausula.length) sectionTitle("Prazo, fidelidade e rescisão");
  const clausulaPrazo = linhasClausula.join("\n");
  if (clausulaPrazo)
  drawParagraph(clausulaPrazo, { size: 9.6, color: gold, bold: true, gap: 5, indent: 3 });

  const responsabilidades = proposta.resp
    ? filtrarFrases(linhasDoTexto(proposta.resp), proposta.frasesExcluidas).join("\n")
    : "Por conta da Contratante.";
  if (responsabilidades) {
    sectionTitle("Responsabilidades da contratante");
    drawParagraph(responsabilidades, { size: 9.5, gap: 3, indent: 2 });
  }

  if (proposta.mostrarKmHr) {
    drawParagraph(
      `KM atual do equipamento: ${value(proposta.km)}. Horímetro atual: ${value(proposta.horimetro)}.`,
      { size: 9.5, bold: true, gap: 4 },
    );
  }

  if (proposta.seguro || proposta.temSeguro) {
    const itensSeguro = filtrarFrases(linhasDoTexto(proposta.seguro || proposta.temSeguro), proposta.frasesExcluidas);
    const condicoesSeguro = filtrarFrases(frasesDoGrupo("seguro", proposta.frasesPersonalizadas), proposta.frasesExcluidas);
    if (itensSeguro.length || condicoesSeguro.length) {
      sectionTitle("Seguro");
      if (itensSeguro.length) drawParagraph(itensSeguro.join("\n"), { size: 9.5, gap: 3, indent: 3 });
      if (condicoesSeguro.length) {
        drawParagraph("CONDIÇÕES:", { size: 10, bold: true, gap: 2, indent: 3 });
        drawParagraph(condicoesSeguro.join("\n"), { size: 9.2, gap: 3, indent: 3 });
      }
    }
  }

  // Cada coluna tem metade da largura; quebra o texto para não invadir a outra coluna.
  const colWidth = contentWidth / 2 - 10;
  const lineH = 4.6;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  const cicloLinhas: string[] = doc.splitTextToSize(`CICLO DE MEDIÇÃO: ${value(proposta.ciclo).toUpperCase()}`, colWidth);
  const pagamentoLinhas: string[] = doc.splitTextToSize(value(proposta.pagamento), colWidth);
  const linhasBox = Math.max(cicloLinhas.length, pagamentoLinhas.length);
  const alturaBox = 14 + (linhasBox - 1) * lineH + 5;

  ensureSpace(alturaBox + 6);
  doc.setDrawColor(...lightLine);
  doc.roundedRect(margin, currentY, contentWidth, alturaBox, 3, 3, "S");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(...gray);
  doc.text("CICLO DE MEDIÇÃO", margin + 5, currentY + 7);
  doc.text("CONDIÇÃO DE PAGAMENTO", margin + contentWidth / 2, currentY + 7);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...dark);
  doc.text(cicloLinhas, margin + 5, currentY + 14, { lineHeightFactor: 1.3 });
  doc.text(pagamentoLinhas, margin + contentWidth / 2, currentY + 14, { lineHeightFactor: 1.3 });
  currentY += alturaBox + 6;

  sectionTitle("Condições de faturamento");
  drawParagraph(
    "O CICLO DE MEDIÇÃO SEGUIRÁ O CALENDÁRIO DA CONTRATANTE, FORMALIZADO NO CONTRATO. A APROVAÇÃO DA MEDIÇÃO PELA CONTRATANTE DEVERÁ OCORRER EM ATÉ 5 (CINCO) DIAS ÚTEIS DO FECHAMENTO DO CICLO; NÃO HAVENDO MANIFESTAÇÃO NESSE PRAZO, A MEDIÇÃO CONSIDERA-SE APROVADA E A NOTA FISCAL SERÁ EMITIDA. O PRAZO DE PAGAMENTO CONTA DA EMISSÃO DA NOTA FISCAL. ATRASO NO PAGAMENTO SUJEITA-SE A MULTA DE 2%, JUROS DE 1% AO MÊS E CORREÇÃO PELO IPCA.",
    { size: 9.4, gap: 6 },
  );

  // Fotos anexadas à proposta (antes não eram desenhadas no PDF).
  const fotosProposta = (Array.isArray(proposta.fotos) ? proposta.fotos : []).filter(
    (foto): foto is string => typeof foto === "string" && foto.startsWith("data:image/"),
  );
  if (fotosProposta.length) {
    sectionTitle("Fotos do equipamento");
    const porLinha = retrato ? 2 : 3;
    const espacoFoto = 4;
    const larguraFoto = (contentWidth - espacoFoto * (porLinha - 1)) / porLinha;
    const alturaFoto = retrato ? 62 : 48;
    let linhaY = currentY;
    fotosProposta.forEach((foto, indice) => {
      const coluna = indice % porLinha;
      if (coluna === 0) {
        ensureSpace(alturaFoto + espacoFoto);
        linhaY = currentY;
      }
      const x = margin + coluna * (larguraFoto + espacoFoto);
      try {
        const { width, height, fileType } = doc.getImageProperties(foto);
        if (width > 0 && height > 0) {
          const escala = Math.min(larguraFoto / width, alturaFoto / height);
          const w = width * escala;
          const h = height * escala;
          doc.addImage(foto, fileType === "JPG" ? "JPEG" : fileType, x + (larguraFoto - w) / 2, linhaY + (alturaFoto - h) / 2, w, h, undefined, "FAST");
          doc.setDrawColor(...lightLine);
          doc.rect(x, linhaY, larguraFoto, alturaFoto, "S");
        }
      } catch {
        /* foto inválida: ignora e segue */
      }
      if (coluna === porLinha - 1 || indice === fotosProposta.length - 1) currentY = linhaY + alturaFoto + espacoFoto;
    });
    currentY += 2;
  }

  const propostaIntegrante =
    "ESTA PROPOSTA COMERCIAL, UMA VEZ APROVADA PELA CONTRATANTE, INTEGRA O CONTRATO DE LOCAÇÃO PARA TODOS OS EFEITOS, INDEPENDENTEMENTE DE TRANSCRIÇÃO, SEJA O INSTRUMENTO CONTRATUAL DA CONTRATADA OU DA CONTRATANTE. EM CASO DE DÚVIDA, OMISSÃO, DIVERGÊNCIA OU CONFLITO ENTRE OS TERMOS DO CONTRATO, DA ORDEM DE COMPRA OU DE QUALQUER OUTRO DOCUMENTO E OS TERMOS DESTA PROPOSTA, PREVALECEM AS CONDIÇÕES DESTA PROPOSTA, QUE REFLETE AS CONDIÇÕES COMERCIAIS EFETIVAMENTE NEGOCIADAS E APROVADAS ENTRE AS PARTES. A APROVAÇÃO DA PROPOSTA, POR ESCRITO OU POR EMISSÃO DE ORDEM DE COMPRA, IMPLICA ACEITAÇÃO INTEGRAL DE TODAS AS SUAS CONDIÇÕES.";
  const encerramento =
    "Agradecemos a oportunidade e a confiança em nossos serviços. Permanecemos à inteira disposição para esclarecer dúvidas e ajustar esta proposta conforme a sua necessidade.\nAtenciosamente,";
  doc.setFont("helvetica", "normal");
  const alturaBlocoFinal =
    12 +
    paragraphHeight(propostaIntegrante, 9.4, 8) +
    8 +
    paragraphHeight(encerramento, 10, 1) +
    6;
  ensureSpace(alturaBlocoFinal);

  sectionTitle("Da proposta como parte integrante");
  drawParagraph(propostaIntegrante, {
    size: 9.4,
    gap: 8,
    keepTogether: true,
  });
  doc.setDrawColor(...lightLine);
  doc.setLineDashPattern([1, 1], 0);
  doc.line(margin, currentY, pageWidth - margin, currentY);
  doc.setLineDashPattern([], 0);
  currentY += 8;
  drawParagraph(encerramento, {
    size: 10,
    color: gray,
    gap: 1,
    keepTogether: true,
  });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...red);
  doc.text(`Equipe ${nomeEmpresa}`, margin, currentY);

  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    drawFooter(page, totalPages);
  }

  const filename = `Proposta_${proposta.numero || proposta.id}_${proposta.contratante || "Cliente"}`
    .replace(/[^a-zA-Z0-9_-]/g, "_");
  doc.setProperties({ title: `${tituloProposta(proposta)} - ${proposta.contratante || "Cliente"}` });
  return entregarPdf(doc, `${filename}.pdf`, modo);
}