namespace ERP.Application.Common.Interfaces;

public interface IExcelExportService
{
    byte[] ExportToExcel<T>(IEnumerable<T> data, string sheetName = "Sheet1");
}

public interface IPdfExportService
{
    byte[] GenerateInvoicePdf(string invoiceNumber, string customerName, decimal amount, DateTime date);
}

public interface IFileStorageService
{
    Task<string> UploadAsync(string fileName, Stream content, string contentType, CancellationToken cancellationToken = default);
    Task<Stream?> DownloadAsync(string filePath, CancellationToken cancellationToken = default);
    Task DeleteAsync(string filePath, CancellationToken cancellationToken = default);
}

