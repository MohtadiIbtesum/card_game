import React, { useState } from "react";
import { auth } from "../firebase"; // Import auth from your firebase.js file
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";

const Auth = () => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const handleAuthAction = async (e) => {
    e.preventDefault();
    setError(""); // Clear previous errors

    if (isRegistering && !name) {
      setError("Please enter your name.");
      return;
    }

    try {
      if (isRegistering) {
        // Register new user
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );
        // Set their display name
        await updateProfile(userCredential.user, { displayName: name });
      } else {
        // Sign in existing user
        await signInWithEmailAndPassword(auth, email, password);
      }
      // On success, the main App component will handle the redirect
    } catch (err) {
      // Provide a user-friendly error message
      setError(
        err.message.replace("Firebase: ", "").replace(/ *\([^)]*\) */g, "")
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 p-4 font-sans">
      <div className="w-full max-w-md bg-gray-800 border border-gray-700 p-8 rounded-xl shadow-2xl text-white">
        <h2 className="text-3xl font-bold mb-6 text-center text-cyan-400">
          {isRegistering ? "Create an Account" : "Welcome to 28"}
        </h2>

        {error && (
          <p className="bg-red-500/20 border border-red-500 text-red-300 p-3 rounded-md mb-4 text-center">
            {error}
          </p>
        )}

        <form onSubmit={handleAuthAction} className="space-y-6">
          {isRegistering && (
            <div>
              <label className="block text-gray-400 mb-1" htmlFor="name">
                Name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-3 bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 transition"
                required
              />
            </div>
          )}
          <div>
            <label className="block text-gray-400 mb-1" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 transition"
              required
            />
          </div>
          <div>
            <label className="block text-gray-400 mb-1" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 transition"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full bg-cyan-600 text-white font-bold p-3 rounded-md hover:bg-cyan-700 transition-colors duration-300"
          >
            {isRegistering ? "Register" : "Login"}
          </button>
        </form>

        <button
          onClick={() => {
            setIsRegistering(!isRegistering);
            setError(""); // Clear errors when switching forms
          }}
          className="mt-6 text-sm text-center w-full text-cyan-400 hover:underline"
        >
          {isRegistering
            ? "Already have an account? Login"
            : "Don't have an account? Register"}
        </button>
      </div>
    </div>
  );
};

export default Auth;
