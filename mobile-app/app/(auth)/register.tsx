import { useState } from "react";
import { router } from "expo-router";
import { Alert, Text } from "react-native";
import { Button, Field, Page } from "../../components/ui";
import { register } from "../../lib/api";
import { colors } from "../../lib/theme";
export default function Register(){const[name,setName]=useState("");const[email,setEmail]=useState("");const[password,setPassword]=useState("");const[busy,setBusy]=useState(false);async function submit(){if(password.length<10){Alert.alert("Password too short","Use at least 10 characters.");return}setBusy(true);try{await register(name.trim(),email.trim(),password);router.replace("/(tabs)")}catch(e){Alert.alert("Account creation failed",e instanceof Error?e.message:"Try again.")}finally{setBusy(false)}}return <Page title="Create account" subtitle="Your data is private to your account."><Field label="Full name" value={name} onChangeText={setName}/><Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address"/><Field label="Password · 10 characters minimum" value={password} onChangeText={setPassword} secureTextEntry/><Button title="Create account" onPress={()=>void submit()} loading={busy}/><Text onPress={()=>router.push("/(auth)/login")} style={{textAlign:"center",color:colors.cyan,marginTop:18}}>I already have an account</Text></Page>}
