import React, { useState, useEffect  } from 'react';
import './LoginRegister.css';
import logo_mail from '../../Components/Assets/logo_mail.png';
import logo_laoid from '../../Components/Assets/laoid_logo.ico';
import axios from 'axios';

const LoginRegister = () => {

  const [state, setState] = useState("Login");
  const [formData, setFormData] = useState({
      firstname: "",
      lastname: "",
      username: "",
      email: "",
      password: "",
      confirm_password: "",
  });

  const changeHandler = (e) => {
      setFormData({...formData, [e.target.name]: e.target.value})
  }

const API_URL = "http://localhost:3000"; 

const login = async () => {
  try {
    const response = await axios.post(`${API_URL}/login`, {
      email: formData.email,
      password: formData.password
    });

    const responseData = response.data;

    if (responseData.success) {
      localStorage.setItem("auth-token", responseData.token);
      window.location.replace("/");
    } else {
      alert(responseData.message || "Login failed");
    }
  } catch (error) {
    console.error("❌ Login error:", error);
    alert("Login failed. Server not reachable?");
  }
};

const signup = async () => {
  if (formData.password !== formData.confirm_password) {
    alert("Passwords do not match");
    return;
  }

  try {
    const response = await axios.post(`${API_URL}/signup`, formData);
    const responseData = response.data;

    if (responseData.success) {
      localStorage.setItem("auth-token", responseData.token);
      window.location.replace("/");
    } else {
      alert(responseData.errors || "Signup failed");
    }
  } catch (error) {
    console.error("❌ Signup error:", error);
    alert("Signup failed. Server not reachable?");
  }
};

  useEffect(() => {
    const checkSDK = setInterval(() => {
      if (window.LaoIdSSO && window.LaoIdSSO.init) {
        clearInterval(checkSDK);

        window.LaoIdSSO.init(
          "660dfa27-5a95-4c88-8a55-abe1310bf579",
          "http://localhost/laoid/auth/callback", 
          false
        );

        const button = document.getElementById("laoid-signin");
        if (button) {
          button.removeEventListener("click", openSSO);
          button.addEventListener("click", openSSO); 
          
        }
      }
    }, 100);

    const onMessage = async (event) => {
      if (event.origin !== "https://demo-sso.tinasoft.io") return;

      const { message, data } = event.data;

      try {
        const response = await fetch(`${API_URL}/laoid/auth/callback`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ authorization_code: data })
        });

        const responseData = await response.json();
        if (responseData.success) {
            localStorage.setItem('auth-token', responseData.token);
            window.location.replace("/");
        }
        else {
            alert(responseData.errors);
        }
      } catch (error) {
        console.error("Error sending auth code to backend:", error);
      }
      
    };

    window.addEventListener("message", onMessage, false);

    return () => {
      clearInterval(checkSDK);
      window.removeEventListener("message", onMessage);
    };
  }, []);

  return (
    <div className="login-page">
      <div className="login-container" style={state === "Sign Up" ? { marginTop: "40px" } : {}}>
        <div className="login-icon">
          <img className="login-logo" src={logo_mail} alt="" />
        </div>
        <h2 className="login-title">{state} with email</h2>

        <div className="login-form">
          {state === "Sign Up"? <input name="firstname" value={formData.firstname} onChange={changeHandler} className="login-input" type="text" placeholder='First Name' />:<></>}
          {state === "Sign Up"? <input name="lastname" value={formData.lastname} onChange={changeHandler} className="login-input" type="text" placeholder='Last Name' />:<></>}
          {state === "Sign Up"? <input name="username" value={formData.username} onChange={changeHandler} className="login-input" type="text" placeholder='Username' />:<></>}
          {state ==="Login" ? <input name="email" value={formData.email} onChange={changeHandler} className="login-input" type="email" placeholder='Email' /> : <></>}
          <input name="password" value={formData.password} onChange={changeHandler} type="password" placeholder="Password" className="login-input" />
          {state === "Sign Up"? <input name="confirm_password" value={formData.confirm_password} onChange={changeHandler} className="login-input" type="password" placeholder='Confirm Password' />:<></>}
          {state === "Sign Up" ?
            <div className="login-options">Already have an account? <span onClick={() => {setState("Login")}}> Log in</span></div>
            : <div className="login-options">Create an account? <span onClick={() => {setState("Sign Up")}}> Sign Up</span></div>
          }
          <button onClick={()=> {state==="Login"? login() : signup()}} className="login-button">{state}</button>
        </div>

        <div className="login-other">
          <div className="divider">Or login with</div>
          <button id="laoid-signin" className="social-btn laoid"> <img className="laoid-logo" src={logo_laoid} alt="Laoid Logo" />LaoID</button>
        </div>

{/*
        <div className="social-login">
          <button className="social-btn google">G</button>
          <button className="social-btn facebook">f</button>
          <button className="social-btn apple"></button>
        </div> */}
      </div>
    </div>
  );
};

export default LoginRegister;
