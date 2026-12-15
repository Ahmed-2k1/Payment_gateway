import React, {useState} from 'react';
import './App.css'; 
import process from 'process';

import { loadStripe } from "@stripe/stripe-js";
const stripePromise = loadStripe(process.env.REACT_APP_KEY);

function App() {
  // The price shown here is for display only. The server decides what is charged:
  // it looks the product up by id and uses its own price.
  const [product] = useState({
    id: "react-from-meta",
    productname: "React from Meta",
    price: 10,
    productBy: "Meta",
  });

  const makePayment = async () => {
    const stripe = await stripePromise;

    const response = await fetch("http://localhost:8282/create-checkout-session", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ productId: product.id }),
    });

    if (!response.ok) {
      alert("Could not start checkout. Please try again.");
      return;
    }

    const session = await response.json();
    stripe.redirectToCheckout({ sessionId: session.id });
  };

  return (
    <div className="App">
      <button className="btn-large blue" onClick={makePayment}>
        Buy React at just ${product.price}
      </button>
    </div>
  );
}

export default App;
