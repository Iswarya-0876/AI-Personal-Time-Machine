import { useState } from "react";
import { router } from "expo-router";
import { Alert, Text } from "react-native";
import { Button, Field, Page } from "../../components/ui";
import { login } from "../../lib/api";
import { colors } from "../../lib/theme";
export default function Login(){const[email,setEmail]=useState("");const[password,setPassword]=useState("");const[busy,setBusy]=useState(false);async function submit(){setBusy(true);try{await login(email.trim(),password);router.replace("/(tabs)")}catch(e){Alert.alert("Sign in failed",e instanceof Error?e.message:"Try again.")}finally{setBusy(false)}}return <Page title="Welcome back" subtitle="Sign in to your personal timeline."><Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address"/><Field label="Password" value={password} onChangeText={setPassword} secureTextEntry/><Button title="Sign in" onPress={()=>void submit()} loading={busy}/><Text onPress={()=>router.push("/(auth)/register")} style={{textAlign:"center",color:colors.cyan,marginTop:18}}>Create a new account</Text></Page>}
