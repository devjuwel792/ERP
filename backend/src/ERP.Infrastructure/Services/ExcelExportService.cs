using ClosedXML.Excel;
using ERP.Application.Common.Interfaces;

namespace ERP.Infrastructure.Services;

public class ExcelExportService : IExcelExportService
{
    public byte[] ExportToExcel<T>(IEnumerable<T> data, string sheetName = "Sheet1")
    {
        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add(sheetName);

        var properties = typeof(T).GetProperties()
            .Where(p => p.Name != "DomainEvents")
            .ToList();

        // Headers
        for (int i = 0; i < properties.Count; i++)
        {
            var cell = worksheet.Cell(1, i + 1);
            cell.Value = properties[i].Name;
            cell.Style.Font.Bold = true;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#17365D");
            cell.Style.Font.FontColor = XLColor.White;
        }

        // Data Rows
        int rowIdx = 2;
        foreach (var item in data)
        {
            for (int colIdx = 0; colIdx < properties.Count; colIdx++)
            {
                var val = properties[colIdx].GetValue(item)?.ToString() ?? string.Empty;
                worksheet.Cell(rowIdx, colIdx + 1).Value = val;
            }
            rowIdx++;
        }

        worksheet.Columns().AdjustToContents();

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return stream.ToArray();
    }
}

