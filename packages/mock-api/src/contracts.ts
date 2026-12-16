export interface Account {
  id: number;
  name: string;
  number: string;
  currency: string;
  balance: number;
}

export interface Movement {
  id: number;
  title: string;
  body: string;
  userId: number;
  typeId: string;
}

export type NewMovement = Omit<Movement, "id">;

export interface MovementType {
  id: string;
  name: string;
}
