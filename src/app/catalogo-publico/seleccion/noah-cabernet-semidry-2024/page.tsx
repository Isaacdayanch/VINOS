import { EditorialWinePage } from "../../_components/EditorialWinePage";
import { editorialMetadata } from "../../_lib/editorial-wine";
import { noahCabernetSemiDry2024 as wine } from "../../_lib/noah-cabernet-semidry-2024";

export const metadata = editorialMetadata(wine);

export default function NoahCabernetSemiDry2024Page() {
  return <EditorialWinePage wine={wine} />;
}
