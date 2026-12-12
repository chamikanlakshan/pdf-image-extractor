import { useState, useEffect, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import JSZip from "jszip"
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { Button, Image, Switch , Box, Flex, Center, CloseButton, VStack, Text, HStack, Link, Input, FileUpload, Checkbox } from "@chakra-ui/react"
import { LuImageDown, LuUpload } from "react-icons/lu"
import { ImSpinner9 } from 'react-icons/im';


pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

const shineEffect = (shineColor = "rgba(255,255,255,0.4)", hoverStyles ={}) => ({
            position: "relative",
            overflow: "hidden",
            _before: {
            content: '""',
            position: "absolute",
            top: 0,
            left: "-100%",
            w: "100%",
            h: "100%",
            color: "white",
            pointerEvents: "none",
            bgImage: `linear-gradient(120deg, transparent, ${shineColor}, transparent)`,
            transition: "left 1s ease",
          },
          _hover: {
            ...hoverStyles,
            _before: { left: "100%" },
          },
          _active: {
          ...hoverStyles,
          transform: "scale(0.97)",
          _before: { left: "100%" },
         },
        })

const AuthorCredit = (props) => {
  return (
    <VStack gap={0} {...props}>
      <Text fontFamily="Inter" color="black" fontWeight="semibold" {...shineEffect("rgba(255, 255, 255, 0.4)",{ color: "blue.400" }) }>
        Created by
      </Text>
      <Text fontFamily="Inter" color="blue.600" fontWeight="bold" {...shineEffect("rgba(255, 255, 255, 0.4)",{ color: "blue.400" }) }>
        Chamika N Lakshan
      </Text>
      <Link href="https://github.com/chamikanlakshan/pdf-image-extractor" fontWeight="semibold" color="black" textDecoration="underline" target="_blank" rel="noopener noreferrer">
        github repo
      </Link>
    </VStack>
  )
}

function App() {

  const [images, setImages] = useState([]);
  const [mode, setMode] = useState("images");
  const [pdfDoc, setPdfDoc] = useState(null);
  const [selected, setSelected] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [passwordBox, setPasswordBox] = useState(false);
  const updatePasswordRef = useRef(null);

    const handlePDFPassword = (e) => {
    e.preventDefault()
    if (updatePasswordRef.current && password) {
        setError("");
        updatePasswordRef.current(password);
        setPassword('');
        setIsLoading(true)
      }
    }

    const hasSelected = selected.length > 0;
    const toggleSelect = (url, checked) => {
      setSelected((prev) =>
    checked
      ? (prev.includes(url) ? prev : [...prev, url])
      : prev.filter((item) => item !== url)
      );
    };
    const handleSelectAll = () => {
      setSelected(hasSelected ? [] : [...images]);
    }

    const handleDownloadSelected = async () => {
    const zip = new JSZip();
    for (const url of selected) {
      const blob = await fetch(url).then((r) => r.blob());
      zip.file(`image-${images.indexOf(url) + 1}.png`, blob);
    }
    const zipBlob = await zip.generateAsync({ type: "blob"});
    const zipUrl = URL.createObjectURL(zipBlob);
    const a = document.createElement("a");
    a.href = zipUrl;
    a.download = "images.zip";
    a.click();
    URL.revokeObjectURL(zipUrl);
    }

  async function loadPdfFile(file) {
  if (!file) return;
  setError("");

    setIsLoading(true);
      try {
        const buffer = await file.arrayBuffer()
        const pdfData = new Uint8Array(buffer)
        const loadingData = pdfjsLib.getDocument({ data: pdfData })
        loadingData.onPassword = (updatePassword, reason) => {
          updatePasswordRef.current = updatePassword;
          setPasswordBox(true)
          setIsLoading(false)

          if (reason === pdfjsLib.PasswordResponses.INCORRECT_PASSWORD){
            setError('Incorrect password. Please try again.');
          }
        }

        const loadedPdf = await loadingData.promise
        setPdfDoc(loadedPdf);
        setPasswordBox(false);
        }
        catch (error) {
        console.error("Error Loading PDF:", error);
        setError("Please upload a valid PDF file.");
        setIsLoading(false);
        setPasswordBox(false);
        }
      }
        useEffect (() =>{
          if (!pdfDoc) return;
          let cancelled = false;

          async function processPdf() {
            setIsLoading(true);
            setImages([])
            setSelected([]);
            for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
              if (cancelled) return;
            const page = await pdfDoc.getPage(pageNum)
              if (mode === "pages") {
                const viewport = page.getViewport({ scale: 2 })
                const canvas = document.createElement("canvas")
                canvas.width = viewport.width
                canvas.height = viewport.height
                const ctx = canvas.getContext("2d")
                await page.render({ canvasContext: ctx, viewport }).promise
                page.cleanup()
                canvas.toBlob((blob) => {
                  if (cancelled || !blob) return;
                  const imageUrl = URL.createObjectURL(blob)
                  setImages ((prev) => [...prev, imageUrl])
                  setIsLoading(false);
                })
            }
            else {
                const operatorList = await page.getOperatorList()
            for (let i = 0; i < operatorList.fnArray.length; i++) {
              if (operatorList.fnArray[i] === pdfjsLib.OPS.paintImageXObject || operatorList.fnArray[i] === pdfjsLib.OPS.paintJpegXObject) {
                const imgName = operatorList.argsArray[i][0]
                const objs = imgName.startsWith("g_") ? page.commonObjs : page.objs;
                objs.get(imgName, (img) => {
                if (cancelled || !img?.bitmap) return;
                const canvas = document.createElement("canvas")
                canvas.width = img.width
                canvas.height = img.height
                const ctx =canvas.getContext("2d")
                ctx.drawImage(img.bitmap, 0, 0)
                canvas.toBlob((blob) => {
                  if (cancelled || !blob) return;
                  const imageUrl = URL.createObjectURL(blob)
                  setImages ((prev) => [...prev, imageUrl])
                  setIsLoading(false);})
              })}
            }}
          }
          if (!cancelled) setIsLoading(false);
        }
        processPdf();
        return () => {
        cancelled = true;
        }
      }, [pdfDoc, mode]);

  return (
    <>
        {!pdfDoc ? (
          <Flex direction="column" align="center" minH="100vh" w="100%">
            <Center w="100%" flex="3" px={6}>
              {passwordBox ? (
                <VStack w="100%"
                as="form"
                onSubmit={handlePDFPassword}
                maxW="500px"
                p={{ base: 8, md: "60px" }}
                shadow="xl"
                borderWidth="1px"
                borderStyle="solid"
                borderColor="gray.100"
                borderRadius="2xl"
                textAlign="center"
                align="stretch"
                gap={4}>
                    <Text fontSize="md" fontWeight="semibold" color="blue.600">This PDF is password protected</Text>
                    <Input value={password} type="password" autoFocus onChange={(e) => setPassword(e.target.value)} 
                    fontSize="lg"
                    color="blue.600"
                    shadow="xl"
                    borderWidth="1px"
                    borderStyle="solid"
                    borderColor="blue.400"
                    borderRadius="2xl"
                    textAlign="center"
                    _focus={{ borderColor: "blue.600" }}></Input>
                    {error &&
                    <Text fontSize="sm" color="red.500" fontWeight="medium">
                    {error} </Text>}
                      <HStack justify="center" gap={3}>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setPasswordBox(false);
                            setPassword("");
                            setError("");
                            updatePasswordRef.current = null;
                          }}
                          {...shineEffect("rgba(37, 99, 235, 0.15)", {
                            color: "black",
                            bg: "blue.50",
                            })}>
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          bg="blue.600"
                          color="white"
                          loading={isLoading}
                          disabled={!password}
                          {...shineEffect("rgba(255, 255, 255, 0.4)", {
                          bg: "blue.600",
                          })}>
                          Unlock PDF
                        </Button>
                      </HStack>
                    </VStack>
                ) : (
            <FileUpload.Root
            maxW="500px"
            w="100%"
            accept={["application/pdf", ".pdf"]}
            maxFiles={1}
            onFileAccept={(details) => loadPdfFile(details.files[0])}
            onFileReject={() => setError("Please upload a valid PDF file.")}> 
            <FileUpload.HiddenInput />
              <FileUpload.Dropzone
                w="100%"
                maxW="500px"
                p={{ base: 16, md: "100px" }}
                shadow="xl"
                borderWidth="1px"
                borderStyle="solid"
                borderColor="gray.100"
                borderRadius="2xl"
                textAlign="center"
                cursor="pointer"
                _dragging={{
                borderColor: "blue.600",
                borderStyle: "solid",
                bg: "blue.50",
                }}
                {...shineEffect("rgba(37, 99, 235, 0.15)", {
                color: "black",
                bg: "blue.50",
                animationName:"scale-in", animationDuration:"2s",
                })}>
                  <FileUpload.DropzoneContent>
                    <VStack>
                      {isLoading ? (
                        <>
                        <Box color="blue.600" animation="spin 0.8s linear infinite">
                          <ImSpinner9 size={32} />
                        </Box>
                          <Text fontWeight="semibold" mt={2}>Loading PDF...</Text>
                        </> 
                          ) : (
                        <>
                          <LuUpload color="blue"/>
                          <Text fontWeight="semibold">Click or drag & drop a PDF</Text>
                          <Text fontSize="sm" color="gray.500">Supports multi-page PDF files</Text>
                              {error && (
                                <Text fontSize="sm" color="red.500" fontWeight="medium">
                                  {error}
                            </Text>
                          )}
                        </>
                      )}
                    </VStack>
                  </FileUpload.DropzoneContent>
                </FileUpload.Dropzone>
              </FileUpload.Root>)}
            </Center>
              <AuthorCredit position="relative" bottom={6} />
          </Flex> ) : (
        <>
          <Flex direction="column" minH="100vh" w="100%" maxW="1200px" mx="auto" p={8}>
              <AuthorCredit position="fixed" align="flex-start"
                fontSize="xs" opacity={0.3} textAlign="left" bottom={6} left={6} transition="0.2s" _hover={{ opacity: 0.8 }}/>
            <Center>
              <HStack position="relative" justify="center" w="100%" px={9}>
                      <Text
                        fontWeight = "semibold"
                        {...shineEffect("rgba(255, 255, 255, 0.4)",{ color: "blue.400" }) }
                        color = {mode === "images" ? "blue.600" : "black"}
                        cursor="pointer"
                        onClick={() => setMode("images")} >
                          Images
                      </Text>
                    <Switch.Root
                        checked = {mode === "pages"}
                        onCheckedChange={(e) => setMode(e.checked ? "pages" : "images")}>
                      <Switch.HiddenInput />
                        <Switch.Control
                            {...shineEffect("rgba(255, 255, 255, 0.4)", {
                            color: "white",
                            bg: "blue.400",})}>
                          <Switch.Thumb />
                        </Switch.Control>
                          <Switch.Label />
                    </Switch.Root>
                  <Text fontWeight = "semibold"
                    {...shineEffect("rgba(255, 255, 255, 0.4)",{ color: "blue.400" }) }
                    color = {mode === "pages" ? "blue.600" : "black"}
                    cursor="pointer"
                    onClick={() => setMode("pages")}>
                      Pages
                  </Text>
                <CloseButton right={0} size="xs" rounded="full"
                  {...shineEffect("rgba(255, 255, 255, 0.4)", {
                  color: "white",
                  bg: "blue.400",})} position="absolute"
                  variant="subtle" color="white" bg="blue.600" ml="auto" onClick={() => { 
                    setPdfDoc(null);
                    setImages([]);
                    setSelected([]);
                    setError("");
                    setPassword("");
                    setPasswordBox(false);
                    updatePasswordRef.current = null; }}/>
              </HStack >
            </Center>
              {images.length > 0 && (       
              <HStack justify="center" mt={5}>
                <Button fontWeight="semibold" color="blue.600" variant="outline"
                {...shineEffect("rgba(255, 255, 255, 0.4)", {
                color: "white",
                bg: "blue.600",
                })} onClick={handleSelectAll}>
                  {hasSelected  ? "Deselect All" : "Select All"}
                </Button>
                <Button fontWeight="semibold" color="blue.600" variant="outline"
                {...shineEffect("rgba(255, 255, 255, 0.4)", {
                color: "white",
                bg: "blue.600",
                })} disabled={selected.length === 0} onClick={handleDownloadSelected}>
                  Download Selected ({selected.length})
                </Button>
              </HStack>)}
            {isLoading && images.length === 0 ? (
            <Center flex="1" w="100%">
              <Box color="blue.600" animation="spin 0.8s linear infinite">
                <ImSpinner9 size={32} />
              </Box>
            </Center>
             ) : (
            <Flex flex="1" wrap="wrap" justify="center" align="flex-start" alignContent="center" mt="5vh" gap={3}>
                {images.map((url, index) => (
              <Box key={url}
                  position="relative"
                  shadow="lg"
                  borderWidth="1px" borderRadius="md" p={3}>
                    <Checkbox.Root
                      position="absolute"
                      top={2} left={2}
                      colorPalette="blue"
                      checked={selected.includes(url)}
                      onCheckedChange={(details) => toggleSelect(url, details.checked === true)}>
                      <Checkbox.HiddenInput />
                      <Checkbox.Control />
                     </Checkbox.Root>
                  <Image mx="auto" src={url} fit="contain" w="100%" h="260px" mb={3}/>
                <Button asChild fontWeight="semibold" color="blue.600" w="100%" variant="outline"
                  {...shineEffect("rgba(255, 255, 255, 0.4)", {
                  color: "white",
                  bg: "blue.600",
                  })}>
                  <a href={url} download={`image-${index + 1}.png`}>
                    <LuImageDown/>
                      Download
                  </a>
                </Button>
              </Box>))}
            </Flex>
            )}
          </Flex>
        </>
        )} 
    </>
  )
}

export default App
