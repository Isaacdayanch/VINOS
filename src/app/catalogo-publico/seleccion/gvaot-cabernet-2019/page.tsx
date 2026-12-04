import { EditorialWinePage } from "../../_components/EditorialWinePage";
import { editorialMetadata } from "../../_lib/editorial-wine";
import { gvaotCabernet2019 as wine } from "../../_lib/gvaot-cabernet-2019";

export const metadata = editorialMetadata(wine);

export default function GvaotCabernet2019Page() {
  return <EditorialWinePage wine={wine} />;
}
