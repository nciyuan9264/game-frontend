type Point = { x: number; y: number };
type Attachment = Point & { owner: string; confirmed?: boolean };

/** Keep the mineral's contact offset when prediction becomes an authoritative catch. */
export class MineralMotion {
    private positions = new Map<number, Point & { owner?: string; offset?: Point }>();

    position(id: number) { return this.positions.get(id); }

    move(id: number, ground: Point, attachment?: Attachment): Point {
        const previous = this.positions.get(id);
        if (!attachment) {
            this.positions.set(id, ground);
            return ground;
        }
        const offset = attachment.confirmed ? { x: 0, y: 0 } : previous?.owner === attachment.owner && previous.offset
            ? previous.offset
            : { x: (previous?.x ?? ground.x) - attachment.x, y: (previous?.y ?? ground.y) - attachment.y };
        const point = { x: attachment.x + offset.x, y: attachment.y + offset.y };
        this.positions.set(id, { ...point, owner: attachment.owner, offset });
        return point;
    }
}
