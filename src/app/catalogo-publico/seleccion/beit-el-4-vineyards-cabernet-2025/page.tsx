import { EditorialWinePage } from "../../_components/EditorialWinePage";
import { editorialMetadata } from "../../_lib/editorial-wine";
import { beitEl4VineyardsCabernet2025 as wine } from "../../_lib/beit-el-4-vineyards-cabernet-2025";

export const metadata = editorialMetadata(wine);

export default function BeitEl4VineyardsCabernet2025Page() {
  return <EditorialWinePage wine={wine} />;
}
