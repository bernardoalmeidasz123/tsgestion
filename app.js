const eventNameInput = document.getElementById("event-name");
const clientNameInput = document.getElementById("client-name");
const eventDateInput = document.getElementById("event-date");
const itemForm = document.getElementById("item-form");
const itemsBody = document.getElementById("items-body");
const feedback = document.getElementById("form-feedback");
const grandTotalEl = document.getElementById("grand-total");
const downloadBtn = document.getElementById("download-pdf");
const summaryEvent = document.getElementById("summary-event");
const summaryClient = document.getElementById("summary-client");
const summaryDate = document.getElementById("summary-date");

const items = [];

eventDateInput.valueAsDate = new Date();

function formatCurrency(value) {
    return value.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
    });
}

function updateSummary() {
    summaryEvent.textContent = eventNameInput.value.trim() || "—";
    summaryClient.textContent = clientNameInput.value.trim() || "—";
    summaryDate.textContent = eventDateInput.value
        ? new Date(eventDateInput.value + "T00:00:00").toLocaleDateString("pt-BR")
        : "—";
    const grandTotal = items.reduce((acc, item) => acc + item.total, 0);
    grandTotalEl.textContent = formatCurrency(grandTotal);
}

function renderTable() {
    itemsBody.innerHTML = "";
    if (!items.length) {
        const row = document.createElement("tr");
        row.className = "placeholder";
        const cell = document.createElement("td");
        cell.colSpan = 5;
        cell.textContent = "Adicione os itens da festa para começar.";
        row.appendChild(cell);
        itemsBody.appendChild(row);
        updateSummary();
        return;
    }

    items.forEach((item, index) => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${item.description}</td>
            <td>${item.quantity}</td>
            <td>${formatCurrency(item.unitPrice)}</td>
            <td>${formatCurrency(item.total)}</td>
            <td>
                <div class="actions">
                    <button aria-label="Remover" class="btn-icon" data-index="${index}">Excluir</button>
                </div>
            </td>
        `;
        itemsBody.appendChild(row);
    });
    updateSummary();
}

itemForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const description = document.getElementById("item-description").value.trim();
    const quantity = Number(document.getElementById("item-quantity").value);
    const unitPrice = Number(document.getElementById("item-unit-price").value);

    if (!description || quantity <= 0 || unitPrice < 0) {
        feedback.textContent = "Preencha todos os campos com valores válidos.";
        return;
    }

    items.push({
        description,
        quantity,
        unitPrice,
        total: quantity * unitPrice,
    });

    feedback.textContent = `Item "${description}" adicionado!`;
    itemForm.reset();
    document.getElementById("item-quantity").value = 1;
    renderTable();
});

itemsBody.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-index]");
    if (!button) return;
    const index = Number(button.dataset.index);
    items.splice(index, 1);
    feedback.textContent = "Item removido.";
    renderTable();
});

[eventNameInput, clientNameInput, eventDateInput].forEach((input) => {
    input.addEventListener("input", updateSummary);
});

async function generatePdf() {
    if (!items.length) {
        feedback.textContent = "Adicione pelo menos um item antes de gerar o PDF.";
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });

    doc.setFontSize(18);
    doc.text("TSGestion · Terra dos Sonhos", 40, 50);
    doc.setFontSize(12);
    doc.text(`Evento: ${summaryEvent.textContent}`, 40, 80);
    doc.text(`Cliente: ${summaryClient.textContent}`, 40, 100);
    doc.text(`Data: ${summaryDate.textContent}`, 40, 120);

    doc.autoTable({
        startY: 150,
        head: [["Item", "Qtd.", "Valor unitário", "Total"]],
        body: items.map((item) => [
            item.description,
            item.quantity,
            formatCurrency(item.unitPrice),
            formatCurrency(item.total),
        ]),
        styles: { halign: "left" },
        headStyles: { fillColor: [127, 90, 240] },
    });

    doc.text(`Total geral: ${grandTotalEl.textContent}`, 40, doc.lastAutoTable.finalY + 30);
    doc.text("Gerado automaticamente pelo TSGestion", 40, doc.lastAutoTable.finalY + 50);

    const fileName = `tsgestion_${summaryEvent.textContent || "orcamento"}.pdf`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");

    doc.save(fileName || "tsgestion_orcamento.pdf");
}

downloadBtn.addEventListener("click", generatePdf);

renderTable();
updateSummary();
