type AvailableRoom = { name: string; capacity: number; ratePerNight: number; currency: string; photoData: string | null };
type StayEstimateProps = { room: AvailableRoom | undefined; nights: number };

export default function StayEstimate({ room, nights }: StayEstimateProps) {
  const total = room ? room.ratePerNight * nights : null;
  return (
    <aside className="reservation-aside">
      <div className="estimate-card selected-room-summary">
        {room?.photoData ? <img className="estimate-room-photo" src={room.photoData} alt={`${room.name} room`} /> : <div className="estimate-room-photo estimate-photo-empty">Room photo</div>}
        <div className="estimate-room-details">
        <p className="mini-label">YOUR REQUEST SUMMARY</p>
        <p className="estimate-location">Digital Executive Lodge · Babati, Manyara</p>
        <h3>{room?.name ?? "Choose an available room"}</h3>
        <div className="estimate-line"><span>Length of stay</span><b>{nights || "—"} {nights === 1 ? "day" : "days"}</b></div>
        <div className="estimate-line"><span>Rate per night</span><b>{room ? new Intl.NumberFormat("en", { style: "currency", currency: room.currency, maximumFractionDigits: 0 }).format(room.ratePerNight) : "—"}</b></div>
        <div className="estimate-total"><strong>Estimated room cost</strong><b>{total !== null && room ? new Intl.NumberFormat("en", { style: "currency", currency: room.currency, maximumFractionDigits: 0 }).format(total) : "—"}</b></div>
        <small className="estimate-note">The lodge confirms the room and final amount before your booking is accepted.</small>
        </div>
      </div>
    </aside>
  );
}
