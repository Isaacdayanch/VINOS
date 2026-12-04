import { EditorialWinePage } from "../../_components/EditorialWinePage";
import { editorialMetadata } from "../../_lib/editorial-wine";
import { noahCabernet2023 as wine } from "../../_lib/noah-cabernet-2023";

export const metadata = editorialMetadata(wine);

export default function NoahCabernet2023Page() {
  return <EditorialWinePage wine={wine} />;
}
