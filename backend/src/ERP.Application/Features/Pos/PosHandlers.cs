using ERP.Domain.Entities.Pos;
using ERP.Domain.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Pos;

public record CreatePosSaleCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid BranchId,
    Guid TerminalId,
    string ReceiptNumber,
    decimal SubTotal,
    decimal TaxAmount,
    decimal DiscountAmount,
    decimal TotalAmount,
    decimal PaidAmount,
    decimal ChangeAmount,
    string PaymentMethod
) : IRequest<Result<Guid>>;

public class CreatePosSaleCommandHandler : IRequestHandler<CreatePosSaleCommand, Result<Guid>>
{
    private readonly IUnitOfWork _unitOfWork;

    public CreatePosSaleCommandHandler(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<Result<Guid>> Handle(CreatePosSaleCommand request, CancellationToken cancellationToken)
    {
        var sale = new PosSale
        {
            TenantId = request.TenantId,
            CompanyId = request.CompanyId,
            BranchId = request.BranchId,
            TerminalId = request.TerminalId,
            ReceiptNumber = request.ReceiptNumber,
            SaleDate = DateTime.UtcNow,
            SubTotal = request.SubTotal,
            TaxAmount = request.TaxAmount,
            DiscountAmount = request.DiscountAmount,
            TotalAmount = request.TotalAmount,
            PaidAmount = request.PaidAmount,
            ChangeAmount = request.ChangeAmount,
            PaymentMethod = request.PaymentMethod
        };

        var repo = _unitOfWork.Repository<PosSale>();
        await repo.AddAsync(sale, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<Guid>.Success(sale.Id);
    }
}
