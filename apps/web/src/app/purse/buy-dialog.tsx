import type { ComponentProps } from "react";
import { PLAY_TICKER } from "@/domain/play-token";
import { Dialog } from "../dialog";
import { BuyRaid } from "./buy-raid";

type BuyDialogProps = ComponentProps<typeof BuyRaid> & { onClose: () => void };

export const BuyDialog = ({ onClose, ...purchase }: BuyDialogProps) => (
  <Dialog title={`Get ${PLAY_TICKER}`} onClose={onClose}>
    <BuyRaid {...purchase} />
  </Dialog>
);
