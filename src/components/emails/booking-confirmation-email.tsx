import React from 'react';

interface BookingConfirmationEmailProps {
  customerName: string;
  bookingDate: string;
  bookingTime: string;
  barberName: string;
  serviceName: string;
}

const mainContainerStyle: React.CSSProperties = {
  fontFamily: 'Arial, sans-serif',
  backgroundColor: '#F4E7D3', // Warm Beige
  margin: '0 auto',
  padding: '20px 0 48px',
  width: '100%',
};

const contentContainerStyle: React.CSSProperties = {
  backgroundColor: '#2B1F1A', // Dark Brown/Wood
  border: '1px solid #5A3E36',
  borderRadius: '8px',
  margin: '0 auto',
  padding: '40px',
  width: '100%',
  maxWidth: '600px',
  color: '#F4E7D3', // Warm Beige text
};

const titleStyle: React.CSSProperties = {
  color: '#D1A054', // Primary Gold/Bronze
  fontSize: '32px',
  fontWeight: 'bold',
  fontFamily: 'Georgia, serif',
  textAlign: 'center',
  margin: '0 0 10px 0',
};

const subtitleStyle: React.CSSProperties = {
  fontSize: '18px',
  lineHeight: '24px',
  textAlign: 'center',
  margin: '0 0 30px 0',
  color: '#F4E7D3',
};

const bodyTextStyle: React.CSSProperties = {
  fontSize: '16px',
  lineHeight: '24px',
  textAlign: 'left',
  color: '#F4E7D3',
};

const detailsContainerStyle: React.CSSProperties = {
  backgroundColor: '#5A3E36', // Warm Medium Brown
  borderRadius: '8px',
  padding: '24px',
  margin: '20px 0',
};

const detailRowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  padding: '8px 0',
};

const detailLabelStyle: React.CSSProperties = {
  color: '#C4B6A8', // Muted foreground
};

const detailValueStyle: React.CSSProperties = {
  fontWeight: 'bold',
  color: '#F4E7D3',
};

const hrStyle: React.CSSProperties = {
  borderColor: '#5A3E36',
  borderWidth: '1px 0 0 0',
  margin: '30px 0',
};

const footerTextStyle: React.CSSProperties = {
  fontSize: '14px',
  color: '#C4B6A8',
  lineHeight: '20px',
};

const appButtonStyle: React.CSSProperties = {
  backgroundColor: '#D1A054',
  color: '#2B1F1A',
  padding: '14px 28px',
  borderRadius: '8px',
  textDecoration: 'none',
  display: 'inline-block',
  fontWeight: 'bold',
  fontSize: '16px',
  margin: '20px 0',
  textAlign: 'center',
};

const appSectionStyle: React.CSSProperties = {
  backgroundColor: '#3D2B24',
  borderRadius: '8px',
  padding: '24px',
  margin: '20px 0',
  textAlign: 'center',
};

const appTitleStyle: React.CSSProperties = {
  fontSize: '18px',
  fontWeight: 'bold',
  marginBottom: '12px',
  color: '#D1A054',
};

const appDescriptionStyle: React.CSSProperties = {
  fontSize: '14px',
  lineHeight: '20px',
  color: '#C4B6A8',
  marginBottom: '16px',
};

const featureListStyle: React.CSSProperties = {
  textAlign: 'left',
  margin: '16px 0',
  paddingLeft: '20px',
};

const featureItemStyle: React.CSSProperties = {
  fontSize: '14px',
  lineHeight: '24px',
  color: '#C4B6A8',
  marginBottom: '8px',
};


const BookingConfirmationEmail: React.FC<BookingConfirmationEmailProps> = ({
  customerName,
  bookingDate,
  bookingTime,
  barberName,
  serviceName,
}) => (
  <div style={mainContainerStyle}>
    <div style={contentContainerStyle}>
      <h1 style={titleStyle}>Taglio Corto</h1>
      <p style={subtitleStyle}>La tua prenotazione è confermata!</p>
      
      <p style={bodyTextStyle}>Ciao {customerName},</p>
      <p style={bodyTextStyle}>Grazie per aver prenotato con noi. Siamo felici di darti il benvenuto nel nostro salone. Ecco i dettagli del tuo appuntamento:</p>
      
      <div style={detailsContainerStyle}>
        <div style={detailRowStyle}>
          <span style={detailLabelStyle}>Servizio:</span>
          <span style={detailValueStyle}>{serviceName}</span>
        </div>
        <div style={detailRowStyle}>
          <span style={detailLabelStyle}>Barbiere:</span>
          <span style={detailValueStyle}>{barberName}</span>
        </div>
        <div style={detailRowStyle}>
          <span style={detailLabelStyle}>Data:</span>
          <span style={detailValueStyle}>{bookingDate}</span>
        </div>
        <div style={detailRowStyle}>
          <span style={detailLabelStyle}>Ora:</span>
          <span style={detailValueStyle}>{bookingTime}</span>
        </div>
      </div>

      <hr style={hrStyle} />
      
      <div style={appSectionStyle}>
        <h2 style={appTitleStyle}>📱 Scarica la nostra App!</h2>
        <p style={appDescriptionStyle}>
          Ottieni il massimo dalla tua esperienza con Taglio Corto
        </p>
        <ul style={featureListStyle}>
          <li style={featureItemStyle}>✓ Ricevi notifiche push per i tuoi appuntamenti</li>
          <li style={featureItemStyle}>✓ Modifica o elimina le tue prenotazioni in autonomia</li>
          <li style={featureItemStyle}>✓ Ricevi avvisi quando si libera un posto</li>
          <li style={featureItemStyle}>✓ Gestisci il tuo profilo e lo storico appuntamenti</li>
          <li style={featureItemStyle}>✓ E tanto altro ancora...</li>
        </ul>
        <a 
          href="https://taglio-corto-pfchj.web.app/" 
          style={appButtonStyle}
        >
          Scarica l'App Ora
        </a>
      </div>

      <hr style={hrStyle} />
      
      <p style={footerTextStyle}>
        Se hai bisogno di modificare o cancellare la tua prenotazione, ti preghiamo di farlo con almeno 24 ore di anticipo contattandoci telefonicamente.
      </p>
       <p style={footerTextStyle}>A presto,<br />Il Team di Taglio Corto</p>
    </div>
  </div>
);

export default BookingConfirmationEmail;
