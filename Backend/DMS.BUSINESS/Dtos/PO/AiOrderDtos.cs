namespace DMS.BUSINESS.Dtos.PO
{
    public class ParseOrderTextRequestDto
    {
        public string RawText { get; set; } = string.Empty;
    }

    public class AiExtractedOrderDto
    {
        public string? CustomerName { get; set; }
        public string? UnloadPointName { get; set; }
        public string? StorageName { get; set; }
        public string? VehicleName { get; set; }
        public string? DeliveryDate { get; set; }
        public string? Representative { get; set; }
        public string? Phone { get; set; }
        public string? Note { get; set; }
        public List<AiExtractedOrderItemDto> Items { get; set; } = new();
    }

    public class AiExtractedOrderItemDto
    {
        public string ProductName { get; set; } = string.Empty;
        public decimal Quantity { get; set; }
        public string? Unit { get; set; }
    }

    public class ParsedOrderResultDto
    {
        public string? CustomerCode { get; set; }
        public string? CustomerName { get; set; }
        public string? RawCustomerName { get; set; }
        public double CustomerConfidence { get; set; }

        public string? StorageCode { get; set; }
        public string? StorageName { get; set; }
        public string? RawStorageName { get; set; }
        public double StorageConfidence { get; set; }

        public string? UnloadPointCode { get; set; }
        public string? UnloadPointName { get; set; }
        public string? RawUnloadPointName { get; set; }
        public double UnloadPointConfidence { get; set; }

        public string? VehicleCode { get; set; }
        public string? VehicleName { get; set; }
        public string? RawVehicleName { get; set; }
        public double VehicleConfidence { get; set; }

        public string? DeliveryDate { get; set; }
        public string? Representative { get; set; }
        public string? Phone { get; set; }
        public string? Note { get; set; }

        public List<ParsedOrderItemDto> Items { get; set; } = new();
        public List<string> Warnings { get; set; } = new();
        public List<string> UnmatchedItems { get; set; } = new();
    }

    public class ParsedOrderItemDto
    {
        public string? MaterialCode { get; set; }
        public string? MaterialName { get; set; }
        public string RawProductName { get; set; } = string.Empty;
        public string? UnitCode { get; set; }
        public string? UnitName { get; set; }
        public decimal Quantity { get; set; }
        public double Confidence { get; set; }
        public bool IsMatched { get; set; }
    }
}
