// src/components/marketplace/BuyerCard.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { MARKETPLACE_STATS } from '../../data/marketplaceMock';

const BUYER_STEPS = [
  { title: 'Publiez votre RFQ', text: 'Produit, quantité, budget et ville de livraison.' },
  { title: 'Recevez jusqu’à 3 devis', text: 'Des grossistes vérifiés répondent sous 24 h.' },
  { title: 'Commandez en sécurité', text: 'Paiement PAPI, Mvola ou Orange Money.' },
];

const BuyerCard = ({ onOpenRfq }) => (
  <aside className="mkt-card mkt-buyer" aria-label="Service acheteur B2B">
    <span className="mkt-buyer__eyebrow">
      <i className="ti ti-headset" aria-hidden="true" />
      Service acheteur B2B
    </span>

    <h2>
      Un besoin précis ?
      <span>Laissez les fournisseurs venir à vous.</span>
    </h2>

    <p className="mkt-buyer__intro">
      Décrivez votre produit et votre volume : nous sollicitons les grossistes
      vérifiés qui correspondent à votre marché.
    </p>

    <ol className="mkt-buyer__steps">
      {BUYER_STEPS.map((step, index) => (
        <li key={step.title}>
          <span className="mkt-buyer__step-number" aria-hidden="true">{index + 1}</span>
          <div>
            <strong>{step.title}</strong>
            <small>{step.text}</small>
          </div>
        </li>
      ))}
    </ol>

    <button type="button" className="mkt-btn mkt-btn--primary mkt-btn--block" onClick={onOpenRfq}>
      <i className="ti ti-file-plus" aria-hidden="true" />
      Publier une demande de devis (RFQ)
    </button>

    <Link to="/register/company" className="mkt-buyer__supplier">
      Vous êtes grossiste ?
      <strong>Devenir fournisseur</strong>
      <i className="ti ti-arrow-right" aria-hidden="true" />
    </Link>

    <div className="mkt-buyer__stats">
      {MARKETPLACE_STATS.slice(0, 2).map((stat) => (
        <div key={stat.label}>
          <strong>{stat.value}</strong>
          <span>{stat.label}</span>
        </div>
      ))}
    </div>

    <div className="mkt-buyer__pay">
      <span>Paiement</span>
      <b>PAPI</b>
      <b>Mvola</b>
      <b>Orange Money</b>
    </div>
  </aside>
);

export default BuyerCard;
