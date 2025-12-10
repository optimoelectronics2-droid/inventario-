// IMPORTAR EXCEL → FIREBASE (products)
async function importarExcel() {
  const file = document.getElementById("excelFile").files[0];
  if (!file) {
    alert("Selecciona un archivo Excel (.xlsx).");
    return;
  }

  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet);

      for (const r of rows) {
        const id = r.id || db.collection("products").doc().id;
        await db.collection("products").doc(id).set({
          name: r.name || "",
          description: r.description || "",
          price: Number(r.price) || 0,
          code: r.code || "",
          createdAt: r.createdAt || new Date().toISOString()
        }, { merge: true });
      }

      alert("Inventario importado correctamente.");
    } catch (err) {
      console.error(err);
      alert("Error al importar Excel: " + err.message);
    }
  };

  reader.readAsArrayBuffer(file);
}

// EXPORTAR FIREBASE → EXCEL
async function exportarExcel() {
  const snap = await db.collection("products").get();
  const data = [];

  snap.forEach(doc => {
    data.push({
      id: doc.id,
      ...doc.data()
    });
  });

  if (!data.length) {
    alert("No hay productos para exportar.");
    return;
  }

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Inventario");
  XLSX.writeFile(wb, "inventario_trifusion.xlsx");
}
